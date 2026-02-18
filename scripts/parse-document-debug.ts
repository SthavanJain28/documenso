/**
 * Debug version - Creates PDF with RED rectangles showing where AI detected fields
 * This helps diagnose alignment issues by visualizing detection vs actual placement
 */
import { PDFDocument, rgb } from '@cantoo/pdf-lib';
import 'dotenv/config';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { detectFieldsFromPdf } from '../packages/lib/server-only/ai/envelope/detect-fields';

const pdfPath = process.argv[2];

if (!pdfPath) {
  console.error('Usage: npx tsx scripts/parse-document-debug.ts <pdf-file>');
  process.exit(1);
}

async function createDebugPdf(pdfPath: string) {
  console.log(`\n📄 Reading PDF: ${pdfPath}`);

  const pdfBuffer = readFileSync(pdfPath);

  console.log('🤖 Detecting fields using AI...');

  const detectedFields = await detectFieldsFromPdf({
    pdfBytes: new Uint8Array(pdfBuffer),
  });

  console.log(`✅ Detected ${detectedFields.length} fields\n`);

  const pdfDoc = await PDFDocument.load(pdfBuffer);
  const pages = pdfDoc.getPages();

  for (const [index, field] of detectedFields.entries()) {
    const page = pages[field.pageNumber - 1];
    if (!page) continue;

    const { width: pageWidth, height: pageHeight } = page.getSize();

    // Convert percentage-based coordinates to actual PDF coordinates
    const fieldWidth = pageWidth * (field.width / 100);
    const fieldHeight = pageHeight * (field.height / 100);
    const fieldX = pageWidth * (field.positionX / 100);
    const fieldY = pageHeight * (field.positionY / 100);

    // PDF coordinates: bottom-left origin
    const pdfY = pageHeight - fieldY - fieldHeight;

    console.log(`Field ${index + 1} (${field.type}):`);
    console.log(`  Page size: ${pageWidth.toFixed(1)} x ${pageHeight.toFixed(1)}`);
    console.log(`  AI detection: ${field.positionX.toFixed(2)}%, ${field.positionY.toFixed(2)}%`);
    console.log(`  PDF coords: x=${fieldX.toFixed(1)}, y=${pdfY.toFixed(1)}`);
    console.log(`  Size: ${fieldWidth.toFixed(1)} x ${fieldHeight.toFixed(1)}\n`);

    // Draw RED rectangle showing detection area
    page.drawRectangle({
      x: fieldX,
      y: pdfY,
      width: fieldWidth,
      height: fieldHeight,
      borderColor: rgb(1, 0, 0), // Red
      borderWidth: 2,
      opacity: 0.8,
    });

    // Draw field number label
    page.drawText(`${index + 1}`, {
      x: fieldX + 2,
      y: pdfY + fieldHeight - 12,
      size: 10,
      color: rgb(1, 0, 0),
    });
  }

  const pdfBytes = await pdfDoc.save();

  const dir = dirname(pdfPath);
  const filename = basename(pdfPath, '.pdf');
  const outputPath = join(dir, `${filename}-DEBUG.pdf`);

  writeFileSync(outputPath, pdfBytes);

  console.log(`✅ Debug PDF saved to: ${outputPath}`);
  console.log(`\nOpen this PDF to see RED rectangles where AI detected fields.`);
  console.log(`If rectangles don't align with actual form fields, there's a coordinate issue.\n`);
}

createDebugPdf(pdfPath).catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
