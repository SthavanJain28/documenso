/**
 * Parse a PDF document and create a new PDF with highlighted + editable fields
 * based on AI-detected field locations from the shared detector pipeline.
 *
 * Usage:
 *   npm run parse-document-pdf <pdf-file>
 *
 * Example:
 *   npm run parse-document-pdf assets/form-fields-test.pdf
 *
 * Output:
 *   {filename}-with-fields.pdf
 */
import { PDFDocument, rgb } from '@cantoo/pdf-lib';
import { FieldType } from '@prisma/client';
import 'dotenv/config';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { detectFieldsFromPdf } from '../packages/lib/server-only/ai/envelope/detect-fields';

const pdfPath = process.argv[2];

if (!pdfPath) {
  console.error('Please provide a PDF file path as an argument');
  console.error('Usage: npm run parse-document-pdf <pdf-file>');
  process.exit(1);
}

const FIELD_HIGHLIGHT_COLORS: Partial<Record<FieldType, ReturnType<typeof rgb>>> = {
  [FieldType.SIGNATURE]: rgb(1, 0.42, 0.42),
  [FieldType.INITIALS]: rgb(1, 0.62, 0.48),
  [FieldType.DATE]: rgb(0.31, 0.8, 0.77),
  [FieldType.NAME]: rgb(1, 0.63, 0.48),
  [FieldType.TEXT]: rgb(0.27, 0.72, 0.82),
  [FieldType.EMAIL]: rgb(0.6, 0.85, 0.78),
  [FieldType.NUMBER]: rgb(0.73, 0.56, 0.81),
  [FieldType.CHECKBOX]: rgb(0.97, 0.86, 0.44),
  [FieldType.RADIO]: rgb(0.97, 0.72, 0.22),
};

const getPlaceholderText = (type: FieldType): string | null => {
  if (type === FieldType.SIGNATURE) {
    return 'Signature';
  }

  if (type === FieldType.DATE) {
    return 'Date';
  }

  if (type === FieldType.NAME) {
    return 'Full Name';
  }

  if (type === FieldType.EMAIL) {
    return 'email@example.com';
  }

  if (type === FieldType.NUMBER) {
    return '0';
  }

  if (type === FieldType.INITIALS) {
    return 'Initials';
  }

  if (type === FieldType.TEXT) {
    return 'Enter text here';
  }

  return null;
};

const createPdfWithFields = async (filePath: string) => {
  console.log(`\n📄 Reading PDF: ${filePath}`);

  const pdfBuffer = readFileSync(filePath);

  console.log('🤖 Detecting fields using AI pipeline...');

  const detectedFields = await detectFieldsFromPdf({
    pdfBytes: new Uint8Array(pdfBuffer),
    onProgress: (progress) => {
      console.log(
        `Progress: ${progress.pagesProcessed}/${progress.totalPages} pages, ${progress.fieldsDetected} fields`,
      );
    },
  });

  console.log(`\n✅ Detected ${detectedFields.length} fields`);

  if (detectedFields.length === 0) {
    console.log('No fields detected. Exiting without output PDF.');
    return;
  }

  const pdfDoc = await PDFDocument.load(pdfBuffer);
  const pages = pdfDoc.getPages();
  const form = pdfDoc.getForm();
  const runFieldPrefix = `ai_field_${Date.now()}`;

  for (let index = 0; index < detectedFields.length; index++) {
    const field = detectedFields[index];
    const page = pages[field.pageNumber - 1];

    if (!page) {
      console.warn(`⚠️ Skipping field ${index + 1}: page ${field.pageNumber} not found`);
      continue;
    }

    const { width: pageWidth, height: pageHeight } = page.getSize();

    const fieldWidth = (pageWidth * field.width) / 100;
    const fieldHeight = (pageHeight * field.height) / 100;
    const fieldX = (pageWidth * field.positionX) / 100;
    const fieldY = (pageHeight * field.positionY) / 100;
    const pdfY = pageHeight - fieldY - fieldHeight;

    const fieldType = field.type as FieldType;
    const fieldName = `${runFieldPrefix}_${fieldType.toLowerCase()}_${index + 1}`;

    const highlightColor = FIELD_HIGHLIGHT_COLORS[fieldType] ?? rgb(0.58, 0.65, 0.65);

    // Draw a solid border + light fill so the detected region is clearly visible
    page.drawRectangle({
      x: fieldX,
      y: pdfY,
      width: fieldWidth,
      height: fieldHeight,
      borderColor: highlightColor,
      borderWidth: 1.5,
      color: highlightColor,
      opacity: 0.18,
    });

    try {
      if (fieldType === FieldType.CHECKBOX) {
        const checkbox = form.createCheckBox(fieldName);

        // Use the full detected bounding box — the highlight already shows the
        // boundary so the widget needs no extra border of its own.
        checkbox.addToPage(page, {
          x: fieldX,
          y: pdfY,
          width: fieldWidth,
          height: fieldHeight,
          borderWidth: 0,
        });

        continue;
      }

      if (fieldType === FieldType.RADIO) {
        const radio = form.createRadioGroup(fieldName);

        // Use the full detected bounding box.
        radio.addOptionToPage(`option_${index + 1}`, page, {
          x: fieldX,
          y: pdfY,
          width: fieldWidth,
          height: fieldHeight,
          borderWidth: 0,
        });

        continue;
      }

      const textField = form.createTextField(fieldName);

      // borderWidth: 0 — the colored highlight already marks the boundary.
      textField.addToPage(page, {
        x: fieldX,
        y: pdfY,
        width: fieldWidth,
        height: fieldHeight,
        borderWidth: 0,
      });

      const placeholderText = getPlaceholderText(fieldType);

      if (placeholderText) {
        try {
          textField.setText(placeholderText);
        } catch {
          // Ignore appearance-related setText failures and continue.
        }
      }

      if (fieldType === FieldType.TEXT && fieldHeight > 30) {
        textField.enableMultiline();
      }
    } catch (error) {
      console.error(`❌ Error creating field ${fieldName}:`, error);
    }
  }

  const pdfBytes = await pdfDoc.save();

  const outputPath = join(dirname(filePath), `${basename(filePath, '.pdf')}-with-fields.pdf`);

  writeFileSync(outputPath, pdfBytes);

  console.log(`✅ PDF with highlighted + editable fields saved to: ${outputPath}\n`);
};

createPdfWithFields(pdfPath).catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
