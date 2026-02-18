/**
 * Test script to understand @cantoo/pdf-lib coordinate systems
 * Creates a PDF with both drawn rectangles and form fields at the same coordinates
 */
import { PDFDocument, rgb } from '@cantoo/pdf-lib';
import { writeFileSync } from 'node:fs';

async function testCoordinates() {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([612, 792]); // Standard letter size

  const { width, height } = page.getSize();
  console.log(`Page size: ${width} x ${height}`);

  // Test coordinates: 100 points from left, 600 points from bottom
  const testX = 100;
  const testY = 600;
  const testWidth = 200;
  const testHeight = 50;

  // Draw a BLUE rectangle (using page.drawRectangle)
  page.drawRectangle({
    x: testX,
    y: testY,
    width: testWidth,
    height: testHeight,
    borderColor: rgb(0, 0, 1), // Blue
    borderWidth: 2,
  });

  page.drawText('Drawn Rectangle (Blue)', {
    x: testX + 5,
    y: testY + testHeight + 5,
    size: 10,
    color: rgb(0, 0, 1),
  });

  // Create a form field (text field) at THE SAME coordinates
  const form = pdfDoc.getForm();
  const textField = form.createTextField('test_field');

  textField.addToPage(page, {
    x: testX,
    y: testY,
    width: testWidth,
    height: testHeight,
    borderWidth: 2,
    borderColor: rgb(1, 0, 0), // Red
  });

  textField.setText('Form Field');

  page.drawText('Form Field should have RED border', {
    x: testX + 5,
    y: testY - 20,
    size: 10,
    color: rgb(1, 0, 0),
  });

  const pdfBytes = await pdfDoc.save();
  writeFileSync('assets/coordinate-test.pdf', pdfBytes);

  console.log('\n✅ Test PDF created: assets/coordinate-test.pdf');
  console.log('\nExpected result:');
  console.log('- Blue drawn rectangle and Red form field should OVERLAP EXACTLY');
  console.log("- If they don't overlap, form fields use different coordinates\n");
}

testCoordinates().catch(console.error);
