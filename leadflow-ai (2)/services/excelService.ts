import * as XLSX from 'xlsx';
import { ProcessedLead } from "../types";

/**
 * Reads a file (CSV/Excel) and returns an array of raw objects.
 */
export const parseFile = async (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

/**
 * Generates a multi-sheet Excel file from processed leads.
 */
export const exportToExcel = (leads: ProcessedLead[]) => {
  const workbook = XLSX.utils.book_new();

  // Group leads by province
  const leadsByProvince: Record<string, ProcessedLead[]> = {};

  leads.forEach(lead => {
    const prov = lead.province.toUpperCase() || 'OTHER';
    if (!leadsByProvince[prov]) {
      leadsByProvince[prov] = [];
    }
    leadsByProvince[prov].push(lead);
  });

  // Create a worksheet for each province
  Object.keys(leadsByProvince).sort().forEach(province => {
    const data = leadsByProvince[province].map(({ id, confidence, ...rest }) => rest); // Exclude internal ID/confidence from export
    const worksheet = XLSX.utils.json_to_sheet(data);
    
    // Auto-width columns (heuristic)
    const wscols = [
      { wch: 30 }, // Name
      { wch: 15 }, // Phone
      { wch: 25 }, // Email
      { wch: 20 }, // City
      { wch: 10 }, // Province
      { wch: 20 }, // Niche
      { wch: 30 }, // Website
      { wch: 15 }, // Website Status
      { wch: 30 }, // Notes
    ];
    worksheet['!cols'] = wscols;

    XLSX.utils.book_append_sheet(workbook, worksheet, province);
  });

  // Add a "Master" sheet with everyone
  const allData = leads.map(({ id, confidence, ...rest }) => rest);
  const masterSheet = XLSX.utils.json_to_sheet(allData);
  XLSX.utils.book_append_sheet(workbook, masterSheet, "MASTER_ALL");

  // Write file
  XLSX.writeFile(workbook, "Processed_Leads_Master.xlsx");
};
