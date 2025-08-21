export interface RCData {
  registrationNumber: string;
  ownerName: string;
  vehicleClass: string;
  fuelType: string;
  engineNumber: string;
  chassisNumber: string;
  manufacturingDate: string;
  registrationDate: string;
  validUpto: string;
  address: string;
  vehicleMake: string;
  vehicleModel: string;
  color: string;
}

export interface ExtractedText {
  front: string;
  back: string;
}

export interface ProcessingResult {
  success: boolean;
  data?: RCData;
  error?: string;
  extractionConfidence?: number;
  processingTime?: number;
}

export interface LLMExtractionResult {
  data: RCData;
  confidence: number;
  processingTime: number;
}
