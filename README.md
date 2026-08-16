# AI Figma Analyzer

Developed by YOKESH D.

AI Figma Analyzer is a lightweight Node.js + Express application that reviews uploaded PDF design files and estimates implementation scope for a product or dashboard. The project is built in an MVC style and supports a browser UI and a CLI.

The project is intended to help with:

- effort estimation based on the uploaded design
- identifying likely API surface area
- suggesting UI modules and core components
- preparing a basic implementation roadmap
- working with a local LLM or OpenAI-compatible LLM

This version is intentionally simple and does not depend on MongoDB. It focuses on a clean design-analysis workflow and practical estimation logic rather than a heavy backend stack.

## What this project does

The app accepts a PDF design upload and processes the text content of that file. From the uploaded artifact and the optional description, it can estimate:

- overall effort duration
- likely number of APIs
- typical UI components
- a starter implementation plan
- recommended backend/frontend stack

It does not fabricate screens/pages when the source does not provide real metadata. This is important because public Figma share links do not give reliable exact frame/page counts without a proper Figma API token.

## Technology stack

- Node.js
- Express.js
- MVC-style routing/controllers/services
- Multer for PDF upload handling
- pdf-parse for PDF text extraction
- Optional OpenAI API integration
- Optional local LLM integration through Ollama-style endpoints

## Project structure

```text
ai-figma-analyzer/
├── app/
│   ├── controllers/
│   │   └── analysisController.js
│   ├── routes/
│   │   └── index.js
│   └── services/
│       └── analysisService.js
├── public/
│   └── index.html
├── tests/
│   └── analysisService.test.js
├── .env.example
├── .gitignore
├── cli.js
├── package.json
├── README.md
├── server.js
└── package-lock.json
```

## Requirements

Before running the project, make sure you have:

- Node.js 18+ recommended
- npm
- a PDF design file to upload

## Installation

From the project root:

```bash
npm install
```

## Environment configuration

The project uses environment variables for optional LLM integration.

Create a `.env` file in the root folder based on `.env.example`:

```bash
cp .env.example .env
```

Example `.env`:

```env
PORT=3000
USE_LOCAL_LLM=false
LOCAL_LLM_URL=http://localhost:11434/api/generate
LOCAL_LLM_MODEL=qwen2.5-coder:7b
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

### Local LLM setup

If you want to use a local model via Ollama or a similar local endpoint, configure:

```env
USE_LOCAL_LLM=true
LOCAL_LLM_URL=http://localhost:11434/api/generate
LOCAL_LLM_MODEL=qwen2.5-coder:7b
```

Then start your local LLM server separately.

### OpenAI setup

If you want OpenAI-powered reasoning instead of local LLM mode, add:

```env
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4o-mini
```

If the API key is not set, the app falls back to rule-based analysis instead of guessing.

## Start the app

### Web app

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

### Development mode

```bash
npm run dev
```

### CLI mode

```bash
npm run cli
```

## How the app works

### 1. Upload a PDF

The browser UI allows the user to upload a design PDF. The file is stored in memory and parsed for text.

### 2. Extract content

The PDF parser extracts text from the design file so the app can analyze the likely product structure and features.

### 3. Estimate scope

The analysis service inspects the description and extracted text and generates:

- effort level
- probable API categories
- likely UI blocks
- implementation plan

### 4. Use LLM if configured

If a valid LLM is configured, the app sends the project context and extracted design text to the model to refine the analysis.

If not, it uses a deterministic fallback model that does not generate fake screen or page counts when there is no valid source metadata.

## API

The server exposes the main analysis endpoint:

```http
POST /api/analyze
```

Form fields:

- projectName
- description
- designFile (required PDF)
- backendPreference
- frontendPreference
- databasePreference
- deploymentPreference

Example request with curl:

```bash
curl -X POST http://localhost:3000/api/analyze \
  -F "projectName=Portfolio-template" \
  -F "description=Analytics dashboard with login, filters, charts, tables, settings, and report export." \
  -F "designFile=@/path/to/design.pdf"
```

## CLI usage

The CLI is useful for quick terminal-based testing.

```bash
node cli.js "Portfolio-template" "Analytics dashboard with login, filters, charts, tables, settings, and report export." "design.pdf"
```

The CLI is simple and can be extended later to accept more structured input.

## Important note about Figma URLs

This project currently focuses on PDF uploads. A public Figma share URL is a valid URL, but it does not reliably expose exact screen or page metadata unless you use the Figma API with a proper token.

Because of that, the app does not invent values from a public URL. If no real PDF metadata or API-backed source is available, it returns a clear status message instead of fake estimates.

This is intentional and prevents inaccurate planning output.

## Recommended product flow

The recommended workflow for real analysis is:

1. upload a PDF design artifact
2. include a useful product description
3. let the app estimate effort and scope
4. use LLM output or fallback analysis for planning
5. refine the result with your team and product requirements

## Example response

```json
{
  "success": true,
  "data": {
    "projectName": "Portfolio-template",
    "summary": "The uploaded design appears to require a large implementation with multiple dashboard modules and reporting flows.",
    "screens": null,
    "pages": null,
    "effort": "Exact estimate unavailable: valid PDF required for accurate counts.",
    "apiCount": 0,
    "uiComponents": [],
    "implementationPlan": [
      "Upload a PDF to generate a real implementation plan."
    ]
  }
}
```

## Next improvements

Possible next steps for this project:

1. integrate real Figma API metadata fetching with a token
2. parse page and frame information more accurately
3. add saved analysis history
4. add a richer React frontend
5. persist analysis reports to a database
6. export results as JSON, markdown, or CSV
7. support multi-page PDF scoring and design summarization

## Good default stack for this product

A practical starting stack is:

- Backend: Node.js + Express
- Frontend: React.js or plain HTML
- Storage: optional MongoDB or local JSON storage
- AI: local Ollama or OpenAI API
- Deployment: AWS, Vercel, Azure, or Render

## License

MIT License

Copyright (c) 2026 YOKESH D

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Notes

This project is intentionally simple and focused on accurate analysis without fabricated values. It is a good starting point for building a more advanced design-estimation and product-planning tool later on.

![alt text](image.png)
![alt text](image-1.png)
![alt text](image-2.png)
![alt text](image-3.png)
<img width="1658" height="865" alt="image" src="https://github.com/user-attachments/assets/e6546a9d-d2d5-4693-944b-2e51f047b791" />
