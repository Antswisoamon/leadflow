import { GoogleGenAI, Type } from "@google/genai";
import { ProcessedLead } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Validates and extracts a clean email address.
 * Now handles non-string inputs (like arrays) gracefully.
 */
const extractEmail = (input: any): string => {
  if (!input) return "";
  
  // Force input to string to handle cases where AI returns arrays ["email@test.com"] or objects
  const text = String(input);
  
  // Robust regex to find email within a string
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const match = text.match(emailRegex);
  
  return match ? match[0].toLowerCase() : "";
};

/**
 * Validates and extracts a clean phone number.
 * Now handles non-string inputs gracefully.
 */
const extractPhone = (input: any): string => {
  if (!input) return "";
  
  const text = String(input);
  
  // 1. Try to find a structured SA match first
  const saPhoneRegex = /(?:\+27|0)\s?\d{2}\s?\d{3}\s?\d{4}/;
  let match = text.match(saPhoneRegex);
  
  if (match) {
    return match[0].replace(/\s/g, "");
  }

  // 2. Fallback: Extract any sequence of 10-15 digits
  const digitsOnly = text.replace(/[^0-9+]/g, "");
  const validLength = digitsOnly.replace(/\D/g, '').length;
  if (validLength >= 10 && validLength <= 15) {
    return digitsOnly;
  }

  return ""; 
};

/**
 * SEARCHES for fresh leads using Gemini's Google Search Tool.
 * Now supports filtering by Website Status.
 */
export const findLiveLeads = async (
  niche: string, 
  location: string, 
  websiteFilter: 'any' | 'has_website' | 'no_website' = 'any'
): Promise<ProcessedLead[]> => {
  
  // Dynamic prompt adjustment based on website preference
  let websiteCriteriaPrompt = "";
  if (websiteFilter === 'has_website') {
    websiteCriteriaPrompt = "CRITICAL: Only list businesses that HAVE a valid, working website URL.";
  } else if (websiteFilter === 'no_website') {
    websiteCriteriaPrompt = "CRITICAL: Only list businesses that DO NOT have a website (or only have a Facebook/social media profile).";
  }

  // Combined System + User Prompt to improve tool stability
  const prompt = `
    You are a lead generation expert for South Africa. 
    Your goal is to find REAL, EXISTENT businesses matching the user's criteria using Google Search.
    
    Rules:
    1. **Search**: Use the Google Search tool to find a list of businesses.
    2. **Extract**: For each business found, extract Name, Phone, Email, Website, and City.
    3. **Format**: Return a valid JSON array string. Do NOT use Markdown code blocks.
    4. **South Africa Context**: Prioritize results in the requested SA city/province.
    5. **Deep Extraction**: Look inside search snippets, descriptions, and titles for email addresses (e.g., info@, sales@).
    
    TASK:
    Find 10 real "${niche}" businesses in "${location}", South Africa.
    ${websiteCriteriaPrompt}
    
    For each business, provide:
    - Business Name
    - Phone Number
    - Email Address (Search hard for this. If found in snippet, include it.)
    - Website URL
    - Specific City/Suburb

    Return the data as a raw JSON array (no backticks) with keys: businessName, phoneNumber, email, city, website.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // Removed systemInstruction from config to prevent RPC errors with tools
      }
    });

    let responseText = response.text;
    if (!responseText) return [];

    // Clean up markdown if the model adds it
    responseText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();

    let rawItems;
    try {
      rawItems = JSON.parse(responseText);
    } catch (e) {
      console.warn("Failed to parse JSON from Live Search response. Raw text:", responseText);
      return [];
    }

    if (!Array.isArray(rawItems)) return [];

    // Map to ProcessedLead structure
    return rawItems.map((item: any, index: number) => {
      const website = item.website || "";
      const websiteStatus = (website && website.length > 5) ? "Has Website" : "No Website";
      
      return {
        id: `live-${Date.now()}-${index}`,
        businessName: item.businessName,
        phoneNumber: extractPhone(item.phoneNumber),
        email: extractEmail(item.email), // Robust extraction
        city: item.city || location,
        province: inferProvince(item.city || location),
        niche: niche,
        website: website,
        websiteStatus: websiteStatus,
        notes: "Live Search Result",
        confidence: 0.9
      };
    });

  } catch (error) {
    console.error("Live Search Error (RPC/Network):", error);
    return [];
  }
};

/**
 * Helper to infer province from city for Live Search results
 */
const inferProvince = (city: string): string => {
  const c = city.toLowerCase();
  if (c.includes('johannesburg') || c.includes('pretoria') || c.includes('sandton') || c.includes('centurion')) return 'GP';
  if (c.includes('cape town') || c.includes('stellenbosch') || c.includes('paarl')) return 'WC';
  if (c.includes('durban') || c.includes('umhlanga') || c.includes('ballito')) return 'KZN';
  if (c.includes('bloemfontein')) return 'FS';
  if (c.includes('port elizabeth') || c.includes('gqeberha') || c.includes('east london')) return 'EC';
  return 'Other';
}

/**
 * Processes a batch of raw data (from Files or Apify).
 */
export const processLeadsBatch = async (
  rawRows: any[], 
  batchId: number,
  targetNiche: string = "General"
): Promise<ProcessedLead[]> => {
  
  const dataString = JSON.stringify(rawRows);

  const systemInstruction = `
    You are an expert data processing assistant specialized in South African business leads.
    Clean, extract, and categorize the provided raw data.
    
    Rules:
    1. **Niche**: Classify as "${targetNiche}".
    2. **Province**: Infer SA Province code (GP, WC, KZN, EC, FS, LP, MP, NW, NC) from City.
    3. **Data**: Extract valid phones and EMAILS.
       - Scan the entire object for email patterns (e.g. in 'socialMedia', 'description', 'contact' fields).
       - If an email is found anywhere in the row data, put it in the email field.
    4. **Output**: JSON Array.
  `;

  const prompt = `Process (Batch ${batchId}): ${dataString}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              businessName: { type: Type.STRING },
              phoneNumber: { type: Type.STRING },
              email: { type: Type.STRING },
              city: { type: Type.STRING },
              province: { type: Type.STRING },
              niche: { type: Type.STRING },
              website: { type: Type.STRING },
              notes: { type: Type.STRING },
              confidence: { type: Type.NUMBER }
            },
            required: ["businessName", "city", "niche", "province"]
          }
        }
      }
    });

    const responseText = response.text;
    if (!responseText) return [];

    const processedItems = JSON.parse(responseText);

    return processedItems.map((item: any, index: number) => {
      const website = item.website || "";
      const websiteStatus = (website && website.trim().length > 0) ? "Has Website" : "No Website";
      
      return {
        id: `batch-${batchId}-row-${index}-${Date.now()}`,
        businessName: item.businessName || "Unknown Business",
        phoneNumber: extractPhone(item.phoneNumber),
        email: extractEmail(item.email), // Robust extraction
        city: item.city || "",
        province: item.province || "Other",
        niche: item.niche || "Unknown",
        website: website,
        websiteStatus: websiteStatus,
        notes: item.notes || "",
        confidence: item.confidence || 0.8
      };
    });

  } catch (error) {
    console.error("Batch Processing Error:", error);
    return [];
  }
};

/**
 * Simple chat interface for the Help Widget.
 */
export const chatWithAI = async (userMessage: string): Promise<string> => {
  const systemInstruction = `
    You are the helpful support assistant for "LeadFlow AI".
    
    **APP OVERVIEW:**
    LeadFlow AI is a tool for South African businesses to find and organize sales leads.
    
    **KEY FEATURES:**
    1. **Lead Finder (Live Search)**: Uses Google Search to find fresh leads in real-time. Best for current data.
    2. **Dataset Archive (Apify)**: Fetches leads from a historical database. Good for bulk data, but might be older.
    3. **Import File**: Allows users to upload their own CSV/Excel files to be processed.
    
    **FILTERS:**
    - **City/Province**: Users can target specific SA locations (e.g., "Cape Town"). The app auto-detects the province (WC, GP, etc.).
    - **Niche**: The type of business (e.g., "Plumber").
    - **Website Status**: Filter by "Has Website" (good for digital marketing services) or "No Website" (good for selling web design services).
    
    **OUTPUT:**
    - Leads are displayed in a table with Phone, Email, and Website info.
    - Users can export the list to a Master Excel file, organized by Province tabs.
    
    **TONE:**
    Be concise, friendly, and professional. Keep answers short (under 3 sentences if possible).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: userMessage,
      config: {
        systemInstruction: systemInstruction,
      }
    });
    return response.text || "I didn't catch that. Could you try again?";
  } catch (error) {
    console.error("Chat Widget Error:", error);
    return "I'm having trouble connecting to the server. Please check your internet connection.";
  }
};
