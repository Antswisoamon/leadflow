export interface RawLead {
  [key: string]: any;
}

export interface ProcessedLead {
  id: string;
  businessName: string;
  phoneNumber: string;
  email: string;
  city: string;
  province: string; // SA Provinces: GP, WC, KZN, etc.
  niche: string; // Changed from Enum to string to support custom input
  website: string;
  websiteStatus: 'Has Website' | 'No Website';
  notes?: string;
  confidence: number; // 0-1 score of AI confidence
}

export interface ProcessingStats {
  total: number;
  processed: number;
  duplicates: number;
  failed: number;
}

export type ProvinceCode = 'EC' | 'FS' | 'GP' | 'KZN' | 'LP' | 'MP' | 'NW' | 'NC' | 'WC' | 'Other';
