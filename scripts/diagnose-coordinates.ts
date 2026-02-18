/**
 * Diagnostic script to understand coordinate transformation through the pipeline
 */
import { PDFDocument } from '@cantoo/pdf-lib';
import 'dotenv/config';
import { readFileSync } from 'node:fs';

import { detectFieldsFromPdf } from '../packages/lib/server-only/ai/envelope/detect-fields';
import { pdfToImages } from '../packages/lib/server-only/ai/pdf-to-images';
import { resizeImageToGeminiImage } from '../packages/lib/utils/images/resize-image-to-gemini-image';

const pdfPath = process.argv[2];

if (!pdfPath) {
  console.error('Usage: npx tsx scripts/diagnose-coordinates.ts <pdf-file>');
  process.exit(1);
}

const main = async () => {
  const pdfBuffer = readFileSync(pdfPath);
  const pdfBytes = new Uint8Array(pdfBuffer);

  console.log('\n=== PDF ANALYSIS ===');

  // Check PDF dimensions
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pdfPage = pdfDoc.getPage(0);
  const { width: pdfWidth, height: pdfHeight } = pdfPage.getSize();
  console.log(`PDF Page Size: ${pdfWidth} x ${pdfHeight} points`);

  // Check image dimensions from pdfToImages
  const pageImages = await pdfToImages(pdfBytes);
  const firstImage = pageImages[0];
  console.log(`Image Size (scale=2): ${firstImage.width} x ${firstImage.height} pixels`);
  console.log(`Image aspect ratio: ${(firstImage.width / firstImage.height).toFixed(4)}`);
  console.log(`PDF aspect ratio: ${(pdfWidth / pdfHeight).toFixed(4)}`);

  // Check resize transformation
  const { transform } = await resizeImageToGeminiImage({ image: firstImage.image });
  console.log('\n=== RESIZE TRANSFORM ===');
  console.log(`Original: ${transform.originalWidth} x ${transform.originalHeight}`);
  console.log(`Resized: ${transform.resizedWidth} x ${transform.resizedHeight}`);
  console.log(`Offset: (${transform.offsetX}, ${transform.offsetY})`);
  console.log(`Target size: ${transform.size}x${transform.size}`);

  // Detect fields and show first few
  console.log('\n=== DETECTING FIELDS ===');
  const detectedFields = await detectFieldsFromPdf({
    pdfBytes,
    onProgress: (p) =>
      console.log(`Progress: ${p.pagesProcessed}/${p.totalPages}, ${p.fieldsDetected} fields`),
  });

  console.log(`\nTotal fields detected: ${detectedFields.length}`);

  if (detectedFields.length > 0) {
    console.log('\n=== FIRST 3 DETECTED FIELDS ===');
    detectedFields.slice(0, 3).forEach((field, i) => {
      console.log(`\nField ${i + 1}:`);
      console.log(`  Type: ${field.type}`);
      console.log(
        `  Position (percentage): X=${field.positionX.toFixed(2)}%, Y=${field.positionY.toFixed(2)}%`,
      );
      console.log(
        `  Size (percentage): W=${field.width.toFixed(2)}%, H=${field.height.toFixed(2)}%`,
      );

      // Calculate PDF coordinates
      const fieldX = (pdfWidth * field.positionX) / 100;
      const fieldY = (pdfHeight * field.positionY) / 100;
      const fieldW = (pdfWidth * field.width) / 100;
      const fieldH = (pdfHeight * field.height) / 100;
      const pdfY = pdfHeight - fieldY - fieldH; // Flip Y axis

      console.log(`  PDF coords (top-left): X=${fieldX.toFixed(1)}, Y=${fieldY.toFixed(1)} pts`);
      console.log(`  PDF coords (bottom-left): X=${fieldX.toFixed(1)}, Y=${pdfY.toFixed(1)} pts`);
      console.log(`  PDF size: W=${fieldW.toFixed(1)}, H=${fieldH.toFixed(1)} pts`);

      // Calculate IMAGE coordinates
      const imgX = (firstImage.width * field.positionX) / 100;
      const imgY = (firstImage.height * field.positionY) / 100;
      const imgW = (firstImage.width * field.width) / 100;
      const imgH = (firstImage.height * field.height) / 100;

      console.log(`  Image coords: X=${imgX.toFixed(1)}, Y=${imgY.toFixed(1)} px`);
      console.log(`  Image size: W=${imgW.toFixed(1)}, H=${imgH.toFixed(1)} px`);
      console.log(`  Confidence: ${field.confidence}`);
    });
  }
};

main().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
