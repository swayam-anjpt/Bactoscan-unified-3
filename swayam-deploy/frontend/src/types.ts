export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  institution: string;
  totalScans: number;
  speciesFound: number;
  highRiskCases: number;
  memberSince: string;
  customModelId?: string;
  role?: 'admin' | 'user' | 'ban';
  analysisCount?: number;
}

export interface ScanResult {
  id: string;
  userId: string;
  timestamp: string;
  bacteriaType: string;
  confidence: number;
  gramType: string;
  shape: string;
  tag: string;
  bacteriaId: string;
  rfid: string;
  description: string;
  scientificDescription: string;
  imageUrl: string;
  stainType: string;
  magnification: string;
  notes: string;
  colonyEstimate: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  feedback?: string;
  verified?: boolean;
  userName?: string;
  userEmail?: string;
}

export interface AnalysisResponse {
  status: 'valid' | 'error';
  message?: string;
  bacteria_type?: string;
  confidence?: number;
  gram_type?: string;
  shape?: string;
  tag?: string;
  bacteria_id?: string;
  rfid?: string;
  description?: string;
  scientific_description?: string;
  colony_estimate?: number;
  risk_level?: 'Low' | 'Medium' | 'High';
}
