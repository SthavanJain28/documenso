/**
 * Standalone Document Parsing Script
 * 
 * This script demonstrates how to use the document parsing pipeline
 * to detect fields in a PDF without requiring the full Documenso app.
 * 
 * Usage:
 *   npx tsx scripts/parse-document-standalone.ts <path-to-pdf>
 * 
 * Or with npm script:
 *   npm run parse-document <path-to-pdf>
 */

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { detectFieldsFromPdf } from '../packages/lib/server-only/ai/envelope/detect-fields/index.js';

type RecipientContext = {
  id: number;
  name: string;
  email: string;
};

const main = async () => {
  const pdfPath = process.argv[2];

  if (!pdfPath) {
    console.error('Usage: node parse-document-standalone.ts <path-to-pdf>');
    console.error('Example: node parse-document-standalone.ts ./sample.pdf');
    process.exit(1);
  }

  const fullPath = resolve(pdfPath);
  
  console.log(`\n📄 Parsing document: ${fullPath}\n`);

  try {
    // Read PDF file
    const pdfBytes = await readFile(fullPath);

    // Optional: Define recipients (if you want fields assigned to specific people)
    const recipients: RecipientContext[] = [
      { id: 1, name: 'John Doe', email: 'john@example.com' },
      { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
    ];

    // Optional: Provide context about the document
    const context = 'This is a contract document with signature and date fields for both parties.';

    let lastProgress = { pagesProcessed: 0, totalPages: 0, fieldsDetected: 0 };

    // Detect fields
    const fields = await detectFieldsFromPdf({
      pdfBytes: new Uint8Array(pdfBytes),
      recipients,
      context,
      onProgress: (progress) => {
        lastProgress = progress;
        console.log(
          `Progress: ${progress.pagesProcessed}/${progress.totalPages} pages processed, ${progress.fieldsDetected} fields detected`,
        );
      },
    });

    console.log(`\n✅ Parsing complete!\n`);
    console.log(`📊 Summary:`);
    console.log(`   Total pages: ${lastProgress.totalPages}`);
    console.log(`   Total fields detected: ${fields.length}\n`);

    if (fields.length > 0) {
      console.log(`🔍 Detected Fields:\n`);
      fields.forEach((field, index) => {
        console.log(`Field ${index + 1}:`);
        console.log(`  Type: ${field.type}`);
        console.log(`  Page: ${field.pageNumber}`);
        console.log(`  Position: (${field.positionX.toFixed(2)}%, ${field.positionY.toFixed(2)}%)`);
        console.log(`  Size: ${field.width.toFixed(2)}% x ${field.height.toFixed(2)}%`);
        if (field.recipientKey) {
          console.log(`  Recipient: ${field.recipientKey}`);
        }
        console.log('');
      });

      console.log(`\n💾 Raw JSON output:\n`);
      console.log(JSON.stringify(fields, null, 2));
    } else {
      console.log('No fields detected in the document.');
    }
  } catch (error) {
    console.error('❌ Error parsing document:', error);
    process.exit(1);
  }
};

main();
