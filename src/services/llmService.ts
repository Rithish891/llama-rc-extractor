import { RCData, ExtractedText, LLMExtractionResult } from "../types";

export class LLMService {
  private static readonly OLLAMA_URL =
    process.env.OLLAMA_URL || "http://localhost:11434/api/generate";
  private static readonly MODEL = process.env.MODEL_NAME || "llama3.1:8b";

  static async extractRCData(
    extractedText: ExtractedText
  ): Promise<LLMExtractionResult> {
    const startTime = Date.now();
    const prompt = this.buildExtractionPrompt(extractedText);

    try {
      const response = await fetch(this.OLLAMA_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.MODEL,
          prompt,
          stream: false,
          format: "json",
          options: {
            temperature: 0.1,
            top_p: 0.9,
            num_predict: 512,
            stop: ["\n\n", "```"],
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const endTime = Date.now();
      const processingTime = endTime - startTime;

      const result = JSON.parse(data.response);
      const { modelConfidence, ...rcData } = result;

      const systemConfidence = this.calculateConfidence(
        rcData as RCData,
        extractedText
      );

      const modelConf =
        typeof modelConfidence === "number" ? modelConfidence : 0.5;
      const finalConfidence = systemConfidence * 0.7 + modelConf * 0.3;

      return {
        data: rcData as RCData,
        confidence: finalConfidence,
        processingTime,
      };
    } catch (error) {
      console.error("LLM Error:", error);
      throw new Error("Failed to extract structured data from text");
    }
  }

  private static calculateConfidence(
    rcData: RCData,
    extractedText: ExtractedText
  ): number {
    let confidenceScore = 0;
    let totalFields = 0;

    const criticalFields = [
      "registrationNumber",
      "ownerName",
      "vehicleClass",
      "fuelType",
    ];

    const importantFields = [
      "engineNumber",
      "chassisNumber",
      "registrationDate",
      "validUpto",
    ];

    const optionalFields = [
      "manufacturingDate",
      "address",
      "vehicleMake",
      "vehicleModel",
      "color",
    ];

    criticalFields.forEach(field => {
      totalFields += 3;
      if (
        rcData[field as keyof RCData] &&
        rcData[field as keyof RCData].trim() !== ""
      ) {
        confidenceScore += 3;
        if (
          field === "registrationNumber" &&
          this.isValidRegistrationFormat(rcData.registrationNumber)
        ) {
          confidenceScore += 1;
          totalFields += 1;
        }
      }
    });

    importantFields.forEach(field => {
      totalFields += 2;
      if (
        rcData[field as keyof RCData] &&
        rcData[field as keyof RCData].trim() !== ""
      ) {
        confidenceScore += 2;
      }
    });

    optionalFields.forEach(field => {
      totalFields += 1;
      if (
        rcData[field as keyof RCData] &&
        rcData[field as keyof RCData].trim() !== ""
      ) {
        confidenceScore += 1;
      }
    });

    const combinedText = (
      extractedText.front +
      " " +
      extractedText.back
    ).toLowerCase();

    if (combinedText.length < 100) {
      confidenceScore *= 0.7;
    }

    const rcKeywords = [
      "registration",
      "vehicle",
      "engine",
      "chassis",
      "owner",
    ];
    const foundKeywords = rcKeywords.filter(keyword =>
      combinedText.includes(keyword)
    ).length;
    const keywordBonus = (foundKeywords / rcKeywords.length) * 0.1;

    const baseConfidence = Math.min(confidenceScore / totalFields, 1.0);
    return Math.min(baseConfidence + keywordBonus, 1.0);
  }

  private static isValidRegistrationFormat(regNumber: string): boolean {
    const patterns = [
      /^[A-Z]{2}\d{2}[A-Z]{1,2}\d{4}$/,
      /^[A-Z]{2}\d{2}[A-Z]{1,3}\d{3,4}$/,
    ];

    return patterns.some(pattern => pattern.test(regNumber));
  }

  private static buildExtractionPrompt(extractedText: ExtractedText): string {
    return `You are an expert at extracting vehicle Registration Certificate (RC) information from OCR text data.

TASK: Extract vehicle information from the provided OCR text of RC front and back images.

OCR TEXT FROM FRONT IMAGE:
${extractedText.front}

OCR TEXT FROM BACK IMAGE:
${extractedText.back}

EXTRACTION RULES:
1. Find the registration number - format like "KA01AB1234", "AP40FC4613", "MH01AB1234"
2. Look for owner name - Extract ONLY the primary owner name (first name appearing after "Owner" or "Name"). 
   - Exclude family relationship details like "S/O" (Son of), "W/O" (Wife of), "D/O" (Daughter of)
   - If multiple names are present separated by commas, extract only the first primary name
3. Vehicle class examples: "LMV", "MCWG", "M-CYCLE/SCOOTER", "MOTOR CAR", etc.
4. Fuel type: "PETROL", "DIESEL", "CNG", "ELECTRIC" (clean up OCR errors like "BRE PETROL" → "PETROL")
5. Engine number - alphanumeric code, usually 10-17 characters
6. Chassis number - 17-character VIN code, often starts with letters
7. Registration date - when vehicle was first registered
8. Validity date - when RC expires (usually 15 years from registration)

IMPORTANT:
- Extract exact values as they appear but clean up OCR errors
- For dates, use DD/MM/YYYY or DD-MM-YYYY format
- If a field is not found, use empty string ""
- Registration numbers are CRITICAL - double check accuracy
- Engine and chassis numbers are alphanumeric codes - be very careful
- modelConfidence: Rate your confidence in the extraction (0.0 to 1.0) based on OCR quality and field visibility

OUTPUT: Return ONLY valid JSON in this exact format with no additional text:

{
  "registrationNumber": "",
  "ownerName": "",
  "vehicleClass": "",
  "fuelType": "",
  "engineNumber": "",
  "chassisNumber": "",
  "registrationDate": "",
  "validity": "",
  "manufacturingDate": "",
  "address": "",
  "vehicleMake": "",
  "vehicleModel": "",
  "color": "",
  "modelConfidence": 0.95
}`;
  }
}
