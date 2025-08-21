import sharp from "sharp";
import path from "path";

export class ImageProcessor {
  static async preprocessImage(inputPath: string): Promise<string> {
    const outputPath = path.join(
      path.dirname(inputPath),
      `processed_${path.basename(inputPath)}`
    );

    await sharp(inputPath)
      .resize(2000, null, {
        withoutEnlargement: true,
        fit: "inside",
      })
      .gamma(1.2)
      .normalize()
      .sharpen()
      .png({ quality: 100 })
      .toFile(outputPath);

    return outputPath;
  }

  static async cleanupFile(filePath: string): Promise<void> {
    const fs = require("fs").promises;
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.error("Error cleaning up file:", error);
    }
  }
}
