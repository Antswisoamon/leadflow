/**
 * Service to interact with Apify Dataset API
 */

const APIFY_USER_ID = "XzKmuYb1XaiTExqX9";
const DEFAULT_APIFY_TOKEN = "apify_api_ZGYx3G96YjnZByRNWFIPGKRfPvyd0e1DLhEU";
const DATASET_ID = "eamdmU5X5u7gcseZd";

export const fetchApifyLeads = async (
  niche: string, 
  location: string, 
  websiteFilter: 'any' | 'has_website' | 'no_website' = 'any',
  token: string = DEFAULT_APIFY_TOKEN
): Promise<any[]> => {
  try {
    // Fetch items from the specific dataset
    const url = `https://api.apify.com/v2/datasets/${DATASET_ID}/items?token=${token}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Apify API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      console.warn("Apify API returned non-array data:", data);
      return [];
    }

    // Robust Filter: Search EVERYWHERE for the location
    const targetLocation = location.toLowerCase().trim();

    const filteredData = data.filter(item => {
      // 1. Location Check
      const itemStr = JSON.stringify(item).toLowerCase();
      const matchesLocation = itemStr.includes(targetLocation);
      if (!matchesLocation) return false;

      // 2. Website Filter Check
      const hasWebsite = item.website && item.website.length > 0 && item.website !== "null";
      
      if (websiteFilter === 'has_website' && !hasWebsite) return false;
      if (websiteFilter === 'no_website' && hasWebsite) return false;

      return true;
    });

    console.log(`Fetched ${data.length} items from Apify. Matching location '${location}' + website '${websiteFilter}': ${filteredData.length}`);

    return filteredData;

  } catch (error) {
    console.error("Failed to fetch Apify leads:", error);
    throw error;
  }
};
