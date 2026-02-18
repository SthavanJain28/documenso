# 📄 Document Parsing Pipeline - Usage Guide

## Overview

The document parsing pipeline uses **Gemini AI** to automatically detect fillable fields in PDF documents. It can identify signatures, dates, text fields, checkboxes, and more.

## 🚀 Quick Start

### Option 1: Basic Parsing (JSON Output)

Get field coordinates and types as JSON:

```bash
npm run parse-document path/to/document.pdf
```

**Example:**

```bash
npm run parse-document assets/form-fields-test.pdf
```

**Output:**

- Console output with field details
- JSON array with coordinates and types

### Option 2: Visual Parsing (Highlighted PDF)

Generate an interactive HTML visualization with detected fields highlighted:

```bash
npm run parse-document-visual path/to/document.pdf
```

**Example:**

```bash
npm run parse-document-visual assets/example.pdf
```

**Output:**

- HTML file saved as `{filename}-annotated.html`
- Interactive visualization showing:
  - Original PDF pages with colored overlays
  - Field type labels
  - Statistics dashboard
  - Detailed field information
  - Click to zoom

### Option 3: PDF with Form Fields (Editable PDF)

**NEW!** Create a PDF with actual editable form fields:

```bash
npm run parse-document-pdf path/to/document.pdf
```

**Example:**

```bash
npm run parse-document-pdf assets/form-fields-test.pdf
```

**Output:**

- PDF file saved as `{filename}-with-fields.pdf`
- Contains interactive, fillable form fields:
  - Text fields (TEXT, EMAIL, NUMBER, DATE, NAME)
  - Checkboxes
  - Radio buttons
  - Dropdown menus
  - Signature fields (as text fields)
- Can be filled in any PDF reader (Adobe Acrobat, Browser, etc.)

**Use Case:** When you need an actual PDF with form fields that users can fill out, not just a visualization.

## 📊 Which Option Should I Use?

| Feature      | JSON Output                                                       | HTML Visualization                                           | PDF with Fields                                                          |
| ------------ | ----------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------ |
| **Use Case** | Development/API integration                                       | Visual preview/presentation                                  | Production-ready fillable forms                                          |
| **Output**   | Console JSON                                                      | Interactive HTML                                             | Editable PDF                                                             |
| **Command**  | `npm run parse-document`                                          | `npm run parse-document-visual`                              | `npm run parse-document-pdf`                                             |
| **Best For** | - Building integrations<br>- Testing/debugging<br>- Data analysis | - Reviewing detection<br>- Presentations<br>- Quality checks | - User-facing documents<br>- Real form filling<br>- Final deliverables   |
| **Pros**     | - Fast<br>- Machine-readable<br>- Programmatic use                | - Visual confirmation<br>- Easy to share<br>- Interactive    | - Professional output<br>- Works in any PDF reader<br>- Production-ready |
| **Cons**     | - Not visual<br>- Requires parsing                                | - Not fillable<br>- HTML only                                | - Slower processing<br>- Larger files                                    |

**Quick Decision:**

- 🔧 **Developers:** Start with JSON output
- 👀 **Preview/QA:** Use HTML visualization
- 📝 **End Users:** Create PDF with fields

## 📊 Example Results

### form-fields-test.pdf

✅ **4 fields detected:**

- 2 × TEXT fields (blue)
- 1 × NAME field (coral)
- 1 × CHECKBOX (yellow)

### example.pdf

✅ **1 field detected:**

- 1 × SIGNATURE field (red)

## 🎨 Field Type Colors

The visual output uses color coding:

| Field Type | Color      | Hex     |
| ---------- | ---------- | ------- |
| SIGNATURE  | Red        | #FF6B6B |
| DATE       | Teal       | #4ECDC4 |
| TEXT       | Blue       | #45B7D1 |
| NAME       | Coral      | #FFA07A |
| EMAIL      | Mint       | #98D8C8 |
| CHECKBOX   | Yellow     | #F7DC6F |
| NUMBER     | Purple     | #BB8FCE |
| DROPDOWN   | Light Blue | #85C1E2 |
| RADIO      | Orange     | #F8B739 |

## 📝 Output Files

### JSON Output (Basic Mode)

Console output with:

```json
{
  "type": "SIGNATURE",
  "positionX": 60.0,
  "positionY": 64.5,
  "width": 27.0,
  "height": 5.0,
  "pageNumber": 1,
  "confidence": "high"
}
```

### HTML Visualization (Visual Mode)

- **Location:** Same directory as input PDF
- **Filename:** `{original-name}-annotated.html`
- **Features:**
  - Full-page images with highlighted fields
  - Color-coded field boxes
  - Field type labels
  - Statistics summary
  - Interactive zoom
  - Field details table

## 🔧 Configuration

The AI model can be configured in:

- **Model:** `gemini-2.5-flash` (in `packages/lib/server-only/ai/envelope/detect-fields/index.ts`)
- **API Key:** `GEMINI_API_KEY` in `.env`

## 💡 Tips

### For Best Results:

1. **Use clear PDFs** - Scanned documents work but may be less accurate
2. **Empty fields** - AI detects unfilled fields; filled fields are ignored
3. **Context helps** - Edit the script to provide document context for better recipient assignment
4. **Multi-page docs** - Works with documents of any length

### If No Fields Detected:

- Document may not have fillable form fields
- All fields might already be filled
- Try adjusting the AI prompt in `detect-fields/index.ts`

## 📂 Directory Structure

```
assets/
├── form-fields-test.pdf                # Input PDF
├── form-fields-test-annotated.html     # Visual HTML output
├── form-fields-test-with-fields.pdf    # PDF with form fields
└── example-with-fields.pdf             # PDF with form fields

scripts/
├── parse-document-standalone.ts        # Basic JSON parsing
├── parse-document-visual.ts            # Visual HTML output
├── parse-document-pdf.ts               # PDF with form fields (NEW!)
└── list-gemini-models.ts               # List available AI models

packages/lib/server-only/ai/
├── gemini.ts                           # Gemini API configuration
└── envelope/detect-fields/
    ├── index.ts                        # Main detection logic
    ├── prompt.ts                       # AI prompts
    ├── schema.ts                       # Field schemas
    └── helpers.ts                      # Utility functions
```

## 🔍 Debugging

### List Available Models

```bash
npm run with:env -- npx tsx scripts/list-gemini-models.ts
```

### Check API Key

Ensure `GEMINI_API_KEY` is set in `.env`:

```env
GEMINI_API_KEY="your-api-key-here"
```

### View Full Error Details

Check the console output for detailed error messages from the AI API.

## 🚀 Programmatic Usage

Import the function directly in your code:

```typescript
import { detectFieldsFromPdf } from '@documenso/lib/server-only/ai/envelope/detect-fields';

const pdfBytes = await readFile('document.pdf');

const fields = await detectFieldsFromPdf({
  pdfBytes: new Uint8Array(pdfBytes),
  recipients: [{ id: 1, name: 'John Doe', email: 'john@example.com' }],
  context: 'Contract document',
  onProgress: (progress) => {
    console.log(`${progress.pagesProcessed}/${progress.totalPages}`);
  },
});

console.log(fields); // Array of detected fields
```

## 📈 Performance

- **Speed:** ~5-15 seconds per page (depends on complexity)
- **Accuracy:** High for standard form fields
- **Concurrency:** Processes 5 pages in parallel
- **Cost:** Uses Gemini API (free tier available)

## ⚙️ Environment Requirements

**Required:**

- ✅ Node.js 22+
- ✅ `GEMINI_API_KEY` environment variable
- ✅ Packages installed (`npm install`)

**Not Required:**

- ❌ Database
- ❌ Authentication
- ❌ Full Documenso app

## 🎯 Next Steps

1. ✅ Run basic parsing to see detected fields
2. ✅ Run visual parsing to see highlighted PDF
3. ✅ Open HTML file in browser
4. 📝 Integrate into your workflow
5. 🔧 Customize prompts for your use case

---

**Questions?** Check the code comments in `scripts/parse-document-visual.ts` for implementation details.
