/**
 * Document Parsing Script with Visual Output
 *
 * Detects fields in a PDF and generates an annotated version showing the detected fields
 *
 * Usage:
 *   npm run parse-document-visual <path-to-pdf>
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

import { detectFieldsFromPdf } from '../packages/lib/server-only/ai/envelope/detect-fields/index.js';
import { pdfToImages } from '../packages/lib/server-only/ai/pdf-to-images.js';

type RecipientContext = {
  id: number;
  name: string;
  email: string;
};

const FIELD_COLORS: Record<string, string> = {
  SIGNATURE: '#FF6B6B',
  DATE: '#4ECDC4',
  TEXT: '#45B7D1',
  NAME: '#FFA07A',
  EMAIL: '#98D8C8',
  CHECKBOX: '#F7DC6F',
  NUMBER: '#BB8FCE',
  DROPDOWN: '#85C1E2',
  RADIO: '#F8B739',
};

const main = async () => {
  const pdfPath = process.argv[2];

  if (!pdfPath) {
    console.error('Usage: npm run parse-document-visual <path-to-pdf>');
    console.error('Example: npm run parse-document-visual assets/form-fields-test.pdf');
    process.exit(1);
  }

  const fullPath = resolve(pdfPath);
  const outputDir = dirname(fullPath);
  const fileName = basename(fullPath, '.pdf');
  const outputPath = join(outputDir, `${fileName}-annotated.html`);

  console.log(`\n📄 Parsing document: ${fullPath}\n`);

  try {
    // Read PDF file
    const pdfBytes = await readFile(fullPath);

    // Optional: Define recipients
    const recipients: RecipientContext[] = [
      { id: 1, name: 'John Doe', email: 'john@example.com' },
      { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
    ];

    // Optional: Provide context
    const context = 'Document with fillable fields for signatures, dates, and text input.';

    let lastProgress = { pagesProcessed: 0, totalPages: 0, fieldsDetected: 0 };

    // Detect fields
    console.log('🔍 Detecting fields...\n');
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

    console.log(`\n✅ Detection complete!\n`);
    console.log(`📊 Summary:`);
    console.log(`   Total pages: ${lastProgress.totalPages}`);
    console.log(`   Total fields detected: ${fields.length}\n`);

    if (fields.length > 0) {
      // Convert PDF pages to images for visualization
      console.log('🎨 Creating annotated visualization...\n');
      const pageImages = await pdfToImages(new Uint8Array(pdfBytes), { scale: 2 });

      // Group fields by page
      const fieldsByPage = new Map<number, typeof fields>();
      fields.forEach((field) => {
        const pageFields = fieldsByPage.get(field.pageNumber) || [];
        pageFields.push(field);
        fieldsByPage.set(field.pageNumber, pageFields);
      });

      // Create annotated images
      const annotatedImages: Array<{ pageNumber: number; dataUrl: string }> = [];

      for (const pageImage of pageImages) {
        const pageFields = fieldsByPage.get(pageImage.pageNumber) || [];

        // Load the page image
        const img = await loadImage(pageImage.image);
        const canvas = createCanvas(pageImage.width, pageImage.height);
        const ctx = canvas.getContext('2d');

        // Draw the original page
        ctx.drawImage(img, 0, 0, pageImage.width, pageImage.height);

        // Draw field annotations
        pageFields.forEach((field, index) => {
          // Convert percentage coordinates to pixel coordinates
          const x = (field.positionX / 100) * pageImage.width;
          const y = (field.positionY / 100) * pageImage.height;
          const w = (field.width / 100) * pageImage.width;
          const h = (field.height / 100) * pageImage.height;

          // Get color for field type
          const color = FIELD_COLORS[field.type] || '#95A5A6';

          // Draw semi-transparent rectangle
          ctx.fillStyle = color + '40'; // 40 = 25% opacity
          ctx.fillRect(x, y, w, h);

          // Draw border
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, w, h);

          // Draw label
          ctx.fillStyle = color;
          ctx.font = 'bold 16px Arial';
          const label = `${field.type}`;
          const labelWidth = ctx.measureText(label).width;

          // Label background
          ctx.fillRect(x, y - 25, labelWidth + 10, 20);

          // Label text
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(label, x + 5, y - 10);
        });

        // Convert canvas to base64 data URL
        const dataUrl = canvas.toDataURL('image/png');
        annotatedImages.push({
          pageNumber: pageImage.pageNumber,
          dataUrl,
        });
      }

      // Generate HTML visualization
      const html = generateHTML(fields, annotatedImages, fileName);
      await writeFile(outputPath, html, 'utf-8');

      console.log(`✅ Annotated visualization saved to:`);
      console.log(`   ${outputPath}\n`);
      console.log(`📂 Open this file in your browser to see detected fields highlighted!\n`);

      // Print field summary
      console.log(`🔍 Detected Fields:\n`);
      fields.forEach((field, index) => {
        console.log(`Field ${index + 1}:`);
        console.log(`  Type: ${field.type}`);
        console.log(`  Page: ${field.pageNumber}`);
        console.log(`  Position: (${field.positionX.toFixed(2)}%, ${field.positionY.toFixed(2)}%)`);
        console.log(`  Size: ${field.width.toFixed(2)}% x ${field.height.toFixed(2)}%`);
        console.log('');
      });
    } else {
      console.log('⚠️  No fields detected in the document.');
      console.log('This might mean:');
      console.log('  - The document has no empty fillable fields');
      console.log('  - All fields are already filled');
      console.log('  - The document is purely text without form fields\n');
    }
  } catch (error) {
    console.error('❌ Error parsing document:', error);
    process.exit(1);
  }
};

function generateHTML(
  fields: any[],
  images: Array<{ pageNumber: number; dataUrl: string }>,
  fileName: string,
): string {
  const fieldsByType = fields.reduce(
    (acc, field) => {
      acc[field.type] = (acc[field.type] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Detected Fields - ${fileName}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px 40px;
        }
        .header h1 {
            font-size: 32px;
            margin-bottom: 10px;
        }
        .header p {
            opacity: 0.9;
            font-size: 16px;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            padding: 30px 40px;
            background: #f8f9fa;
            border-bottom: 1px solid #e9ecef;
        }
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 12px;
            border-left: 4px solid #667eea;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .stat-card h3 {
            font-size: 14px;
            color: #6c757d;
            margin-bottom: 8px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .stat-card p {
            font-size: 28px;
            font-weight: bold;
            color: #212529;
        }
        .legend {
            padding: 30px 40px;
            background: white;
            border-bottom: 1px solid #e9ecef;
        }
        .legend h2 {
            font-size: 20px;
            margin-bottom: 20px;
            color: #212529;
        }
        .legend-items {
            display: flex;
            flex-wrap: wrap;
            gap: 15px;
        }
        .legend-item {
            display: flex;
            align-items: center;
            padding: 8px 16px;
            background: #f8f9fa;
            border-radius: 8px;
            font-size: 14px;
        }
        .legend-color {
            width: 24px;
            height: 24px;
            border-radius: 4px;
            margin-right: 10px;
            border: 2px solid rgba(0,0,0,0.1);
        }
        .pages {
            padding: 40px;
        }
        .page {
            margin-bottom: 60px;
        }
        .page:last-child {
            margin-bottom: 0;
        }
        .page h3 {
            font-size: 18px;
            color: #495057;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #e9ecef;
        }
        .page-image {
            width: 100%;
            border-radius: 8px;
            box-shadow: 0 4px 16px rgba(0,0,0,0.1);
            cursor: pointer;
            transition: transform 0.2s;
        }
        .page-image:hover {
            transform: scale(1.02);
        }
        .fields-list {
            margin-top: 20px;
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
        }
        .field-item {
            background: white;
            padding: 15px;
            margin-bottom: 10px;
            border-radius: 6px;
            border-left: 4px solid #667eea;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .field-item:last-child {
            margin-bottom: 0;
        }
        .field-type {
            font-weight: bold;
            color: #212529;
            margin-bottom: 5px;
        }
        .field-details {
            font-size: 14px;
            color: #6c757d;
        }
        .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0,0,0,0.9);
            justify-content: center;
            align-items: center;
        }
        .modal.active {
            display: flex;
        }
        .modal-content {
            max-width: 95%;
            max-height: 95%;
            object-fit: contain;
        }
        .close {
            position: absolute;
            top: 20px;
            right: 40px;
            color: white;
            font-size: 40px;
            font-weight: bold;
            cursor: pointer;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📄 Document Field Detection Results</h1>
            <p>${fileName}.pdf</p>
        </div>

        <div class="stats">
            <div class="stat-card">
                <h3>Total Fields</h3>
                <p>${fields.length}</p>
            </div>
            <div class="stat-card">
                <h3>Pages Analyzed</h3>
                <p>${images.length}</p>
            </div>
            <div class="stat-card">
                <h3>Field Types</h3>
                <p>${Object.keys(fieldsByType).length}</p>
            </div>
        </div>

        <div class="legend">
            <h2>🎨 Field Types Legend</h2>
            <div class="legend-items">
                ${Object.entries(FIELD_COLORS)
                  .map(([type, color]) => {
                    const count = fieldsByType[type] || 0;
                    if (count === 0) return '';
                    return `<div class="legend-item">
                        <div class="legend-color" style="background-color: ${color};"></div>
                        <span><strong>${type}</strong> (${count})</span>
                    </div>`;
                  })
                  .join('')}
            </div>
        </div>

        <div class="pages">
            ${images
              .map((image, idx) => {
                const pageFields = fields.filter((f) => f.pageNumber === image.pageNumber);
                return `
                    <div class="page">
                        <h3>📖 Page ${image.pageNumber}</h3>
                        <img src="${image.dataUrl}" alt="Page ${image.pageNumber}" class="page-image" onclick="openModal('${image.dataUrl}')">
                        
                        ${
                          pageFields.length > 0
                            ? `
                            <div class="fields-list">
                                <h4 style="margin-bottom: 15px; color: #495057;">Detected Fields on This Page:</h4>
                                ${pageFields
                                  .map(
                                    (field, i) => `
                                    <div class="field-item" style="border-left-color: ${FIELD_COLORS[field.type] || '#95A5A6'};">
                                        <div class="field-type">Field ${i + 1}: ${field.type}</div>
                                        <div class="field-details">
                                            Position: (${field.positionX.toFixed(1)}%, ${field.positionY.toFixed(1)}%) | 
                                            Size: ${field.width.toFixed(1)}% × ${field.height.toFixed(1)}% |
                                            Confidence: ${field.confidence || 'N/A'}
                                        </div>
                                    </div>
                                `,
                                  )
                                  .join('')}
                            </div>
                        `
                            : ''
                        }
                    </div>
                `;
              })
              .join('')}
        </div>
    </div>

    <div id="modal" class="modal" onclick="closeModal()">
        <span class="close">&times;</span>
        <img id="modal-img" class="modal-content">
    </div>

    <script>
        function openModal(src) {
            document.getElementById('modal').classList.add('active');
            document.getElementById('modal-img').src = src;
        }
        function closeModal() {
            document.getElementById('modal').classList.remove('active');
        }
    </script>
</body>
</html>`;
}

main();
