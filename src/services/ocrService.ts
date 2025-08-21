import Tesseract from "tesseract.js";
import { ImageProcessor } from "../utils/imageProcessor";

export class OCRService {
  static async extractTextFromImage(imagePath: string): Promise<string> {
    try {
      const processedImagePath = await ImageProcessor.preprocessImage(
        imagePath
      );

      const {
        data: { text },
      } = await Tesseract.recognize(processedImagePath, "eng", {
        logger: m => console.log(m),
      });

      await ImageProcessor.cleanupFile(processedImagePath);

      return text;
    } catch (error) {
      console.error("OCR Error:", error);
      throw new Error("Failed to extract text from image");
    }
  }
}
