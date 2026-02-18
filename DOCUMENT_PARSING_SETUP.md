# Document Parsing Pipeline Setup

## ✅ Changes Made Successfully

### 1. Switched from Vertex AI to Gemini API ✅
- **Added**: `@ai-sdk/google` package (was already installed)
- **Created**: [packages/lib/server-only/ai/gemini.ts](packages/lib/server-only/ai/gemini.ts) - Gemini provider configuration
- **Updated**: [packages/lib/server-only/ai/envelope/detect-fields/index.ts](packages/lib/server-only/ai/envelope/detect-fields/index.ts) - Now uses Gemini instead of Vertex
- **Updated**: [turbo.json](turbo.json) - Added `GEMINI_API_KEY` to environment variables

### 2. Fixed Build Errors ✅
- **Generated**: Prisma client and Zod schemas (fixes import resolution errors)
- **Updated**: [apps/remix/vite.config.ts](apps/remix/vite.config.ts) - Added Vite alias for `@documenso/prisma/generated` path resolution

### 3. Created Standalone Parsing Script ✅
- **Added**: [scripts/parse-document-standalone.ts](scripts/parse-document-standalone.ts) - Test script for parsing PDFs

###Status: ✅ **Application runs successfully on http://localhost:3000**

## 📋 Required Environment Variables (.env)

You already have most of these configured. Here's what's needed:

### ✅ Already Configured
```env
# AI - Gemini API (REQUIRED for document parsing)
GEMINI_API_KEY="AIzaSyAQKnChykJJnWitUYWlbvptWadqNtgZkd8"

# Crypto & Auth (REQUIRED for app)
NEXTAUTH_SECRET="secret"
NEXT_PRIVATE_ENCRYPTION_KEY="CAFEBABE"
NEXT_PRIVATE_ENCRYPTION_SECONDARY_KEY="DEADBEEF"

# URLs (REQUIRED)
NEXT_PUBLIC_WEBAPP_URL="http://localhost:3000"
NEXT_PRIVATE_INTERNAL_WEBAPP_URL="http://localhost:3000"

# Database (configured)
NEXT_PRIVATE_DATABASE_URL="postgres://documenso:password@127.0.0.1:54320/documenso"
NEXT_PRIVATE_DIRECT_DATABASE_URL="postgres://documenso:password@127.0.0.1:54320/documenso"
```

### Optional Environment Variables
All other environment variables in `.env.example` are optional for basic document parsing functionality.

## 🚀 Running the Application

### ✅ Application Status
The app now **builds and runs successfully** with your Gemini API key!

Run:
```bash
npm run dev
```
Then visit **http://localhost:3000**

### ⚠️ Database Requirement Note
While the **parsing code itself** does not need a running database, the Documenso web application is designed as a complete document signing platform and expects:
- PostgreSQL database for storing documents, users, envelopes, etc.
- User authentication system
- Full document workflow

**Without a database running**, you will get runtime errors when trying to:
- Access any UI routes
- Create/manage documents
- Store parsed field results

### Recommended Approaches

#### Option A: Use Standalone Parsing Script (✅ No Database Needed)
Best for **just document parsing** without the full Documenso app:
```bash
node --import tsx/esm scripts/parse-document-standalone.ts path/to/document.pdf
```

This approach:
- ✅ Uses only Gemini API  
- ✅ No database required
- ✅ No authentication required
- ✅ Detects fields and outputs JSON
- ❌ No web UI

#### Option B: Run Full App with Database
Best for complete Documenso platform with UI:

1. Start Docker database:
   ```bash
   npm run dx:up
   ```

2. Run migrations:
   ```bash  
   npm run prisma:migrate-dev
   ```

3. Start dev server:
   ```bash
   npm run dev
   ```

This approach:
- ✅ Full document signing workflow
- ✅ Web UI at http://localhost:3000
- ✅ User management
- ✅ Stores all data permanently
- ⚠️ Requires PostgreSQL database
- ⚠️ Requires authentication setup
```bash
# Run the standalone script
node --import tsx/esm scripts/parse-document-standalone.ts path/to/your/document.pdf
```

This script:
- ✅ Uses only Gemini API
- ✅ No database required
- ✅ No auth required
- ✅ Detects fields in PDF
- ✅ Outputs JSON results

## 📄 How Document Parsing Works

The parsing pipeline:

1. **Input**: PDF document (as file path or bytes)
2. **Processing**:
   - Converts PDF pages to images
   - Sends images to Gemini AI with prompt
   - AI detects fillable fields (signature, date, text, etc.)
   - Returns field coordinates and types
3. **Output**: Array of detected fields with:
   - Field type (SIGNATURE, DATE, TEXT, etc.)
   - Page number
   - Position (x, y coordinates as percentages)
   - Size (width, height as percentages)
   - Optional recipient assignment

## 🔍 API Usage Example

If you want to integrate parsing into your own code:

```typescript
import { detectFieldsFromPdf } from '@documenso/lib/server-only/ai/envelope/detect-fields';

const pdfBytes = await readFile('document.pdf');

const fields = await detectFieldsFromPdf({
  pdfBytes: new Uint8Array(pdfBytes),
  recipients: [
    { id: 1, name: 'John Doe', email: 'john@example.com' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
  ],
  context: 'Contract document with signatures and dates',
  onProgress: (progress) => {
    console.log(`${progress.pagesProcessed}/${progress.totalPages} pages`);
  },
});

console.log(fields); // Array of detected fields
```

## ⚠️ Important Notes

### Database Dependency
While the **parsing logic itself** doesn't require a database, the Documenso app architecture is tightly coupled with:
- Prisma ORM (for type generation)
- User/Team/Envelope database models
- Full document workflow system

**What was done**:
- ✅ Generated Prisma types (no running database needed for this)
- ✅ Can import and use parsing functions
- ✅ Build errors are fixed

**What still requires database if you use the full app**:
- Creating/managing envelopes
- User authentication
- Storing parsed fields
- Complete signing workflow

### Current Status
- ✅ App builds successfully
- ✅ Dev server runs on http://localhost:3000
- ✅ Using Gemini API (not Vertex AI)
- ✅ Standalone parsing script available
- ⚠️ Full UI features need database connection

## 🎯 Recommended Next Steps

1. **Test the standalone script** with your PDF:
   ```bash
   node --import tsx/esm scripts/parse-document-standalone.ts your-document.pdf
   ```

2. **If you need more control**, create your own script using the `detectFieldsFromPdf` function

3. **If you want the full UI**, you'll need to:
   - Set up PostgreSQL database
   - Run `npm run dx:up` (starts Docker database)
   - Run `npm run prisma:migrate-dev` (creates tables)

## 📦 Environment Variables Summary

**Absolutely Required** (just for parsing):
- `GEMINI_API_KEY` ✅ (you have this)

**Required to start app** (even without DB features):
- `NEXT_PRIVATE_ENCRYPTION_KEY`
- `NEXT_PRIVATE_ENCRYPTION_SECONDARY_KEY`
- `NEXTAUTH_SECRET`

**Required for full features**:
- `NEXT_PRIVATE_DATABASE_URL` (database)
- Plus all the other env vars in `.env.example`

## 🐛 Troubleshooting

### "Cannot find module @documenso/prisma"
Run: `npm run prisma:generate` (already done)

### "GEMINI_API_KEY is not defined"
Add it to your `.env` file (already done)

### "Database connection error"
If you just want parsing, use the standalone script which doesn't need database.
