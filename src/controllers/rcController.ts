import { Request, Response } from "express";
import { OCRService } from "../services/ocrService";
import { LLMService } from "../services/llmService";
import { ImageProcessor } from "../utils/imageProcessor";
import { ProcessingResult } from "../types";

export class RCController {
  static async extractRCData(req: Request, res: Response): Promise<void> {
    const startTime = Date.now();
    let frontImagePath: string | undefined;
    let backImagePath: string | undefined;

    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };

      if (!files?.front || !files?.back) {
        res.status(400).json({
          success: false,
          error: "Both front and back images are required",
        });
        return;
      }

      const frontImage = files.front[0];
      const backImage = files.back[0];

      frontImagePath = frontImage.path;
      backImagePath = backImage.path;

      const allowedMimeTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
      ];
      if (
        !allowedMimeTypes.includes(frontImage.mimetype) ||
        !allowedMimeTypes.includes(backImage.mimetype)
      ) {
        res.status(400).json({
          success: false,
          error:
            "Invalid file type. Only JPEG, PNG, and WebP images are allowed",
        });
        return;
      }

      console.log(
        `Processing RC images - Front: ${frontImage.originalname}, Back: ${backImage.originalname}`
      );

      const ocrStartTime = Date.now();
      const [frontText, backText] = await Promise.all([
        OCRService.extractTextFromImage(frontImagePath),
        OCRService.extractTextFromImage(backImagePath),
      ]);
      const ocrTime = Date.now() - ocrStartTime;

      if (!frontText.trim() && !backText.trim()) {
        res.status(400).json({
          success: false,
          error:
            "No text could be extracted from the images. Please ensure images are clear and contain text.",
        });
        return;
      }

      console.log(
        `OCR completed in ${ocrTime}ms, extracting structured data...`
      );

      const llmResult = await LLMService.extractRCData({
        front: frontText,
        back: backText,
      });

      await Promise.all([
        ImageProcessor.cleanupFile(frontImagePath),
        ImageProcessor.cleanupFile(backImagePath),
      ]);

      const totalProcessingTime = Date.now() - startTime;

      console.log(`Processing completed:
        - OCR Time: ${ocrTime}ms
        - LLM Time: ${llmResult.processingTime}ms
        - Total Time: ${totalProcessingTime}ms
        - Confidence: ${(llmResult.confidence * 100).toFixed(1)}%
        - Quality: ${RCController.getQualityRating(llmResult.confidence)}`);

      const result: ProcessingResult = {
        success: true,
        data: llmResult.data,
        extractionConfidence: Math.round(llmResult.confidence * 10000) / 10000,
        processingTime: totalProcessingTime,
      };

      res.json(result);
    } catch (error) {
      console.error("Processing error:", error);

      if (frontImagePath) {
        await ImageProcessor.cleanupFile(frontImagePath).catch(console.error);
      }
      if (backImagePath) {
        await ImageProcessor.cleanupFile(backImagePath).catch(console.error);
      }

      const result: ProcessingResult = {
        success: false,
        error:
          error instanceof Error ? error.message : "Unknown error occurred",
        processingTime: Date.now() - startTime,
      };

      res.status(500).json(result);
    }
  }

  private static getQualityRating(confidence: number): string {
    if (confidence >= 0.9) return "Excellent";
    if (confidence >= 0.8) return "Very Good";
    if (confidence >= 0.7) return "Good";
    if (confidence >= 0.6) return "Fair";
    if (confidence >= 0.5) return "Poor";
    return "Very Poor";
  }
}
