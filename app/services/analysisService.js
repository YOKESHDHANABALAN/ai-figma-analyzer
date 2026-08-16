const fs = require('fs');
const pdfParse = require('pdf-parse');
const OpenAI = require('openai');

function isValidFigmaUrl(url = '') {
  const value = (url || '').trim();
  if (!value) return false;

  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();

    if (!['figma.com', 'www.figma.com'].includes(host) && !host.endsWith('.figma.com')) {
      return false;
    }

    const allowedPrefixes = ['/file/', '/design/', '/proto/', '/board/', '/plugin/'];
    if (pathname === '/' || allowedPrefixes.some((prefix) => pathname.startsWith(prefix))) {
      return !value.toLowerCase().includes('file/example') && !value.toLowerCase().includes('wwwhttps://');
    }

    return false;
  } catch (error) {
    return false;
  }
}

function estimateEffort({ screens = null, pages = null, description = '' }) {
  if (screens === null || pages === null) {
    return 'Need Figma URL or PDF to estimate accurately';
  }

  const descriptionText = description.toLowerCase();
  const complexityBoost = [
    'dashboard', 'analytics', 'chart', 'auth', 'admin', 'settings', 'workflow', 'report', 'profile'
  ].some((term) => descriptionText.includes(term)) ? 1.2 : 1;

  const totalScreens = screens + pages;
  const effortPoints = Math.round(totalScreens * 3.5 * complexityBoost);

  if (effortPoints < 12) return 'Small (1-2 weeks)';
  if (effortPoints < 25) return 'Medium (3-5 weeks)';
  return 'Large (6-10+ weeks)';
}

function estimateApis({ screens = null, description = '' }) {
  if (screens === null) {
    return {
      count: 0,
      types: []
    };
  }

  const descriptionText = description.toLowerCase();
  const baseCount = Math.max(3, Math.ceil(screens / 2));
  const apiBoost = descriptionText.includes('dashboard') || descriptionText.includes('admin') ? 2 : 0;

  return {
    count: baseCount + apiBoost,
    types: [
      'Authentication API',
      'User profile API',
      'Dashboard analytics API',
      'CRUD API for business data',
      'File upload / media API'
    ].slice(0, Math.min(5, baseCount + apiBoost))
  };
}

function inferUiComponents({ description = '', screens = 5 }) {
  const text = description.toLowerCase();
  const components = [
    'Sidebar navigation',
    'Top header bar',
    'Search and filters',
    'Cards and KPI widgets',
    'Data tables',
    'Forms and modals',
    'Charts and charts panels',
    'User profile settings'
  ];

  const extras = [];
  if (text.includes('login') || text.includes('auth')) extras.push('Login / signup screens');
  if (text.includes('chart') || text.includes('analytics')) extras.push('Visualization dashboard');
  if (text.includes('report')) extras.push('Export/report screen');
  if (text.includes('settings')) extras.push('Settings and preferences');
  if (text.includes('table') || text.includes('list')) extras.push('List/detail CRUD screens');

  const selected = [...components, ...extras].slice(0, Math.max(5, Math.min(10, screens + 2)));

  return [...new Set(selected)];
}

function buildImplementationPlan({ projectName = 'Figma Design', description = '' }) {
  const text = description.toLowerCase();
  const plan = [
    'Clarify the business flows and user roles for the design.',
    'Map screens to feature modules and define reusable UI components.',
    'Set up the Express MVC structure and route/controller/service layers.',
    'Build the frontend shell using a simple response UI and static templates.',
    'Implement API contracts for authentication, data listing, reporting, and settings.',
    'Add validation, error handling, and a clean presentation layer for results.',
    'Bundle the CLI and web entry points to allow quick analysis from terminal or browser.'
  ];

  if (text.includes('dashboard') || text.includes('admin')) {
    plan.splice(2, 0, 'Design dashboard-specific widgets such as cards, tables, filters, and chart blocks.');
  }

  if (text.includes('auth')) {
    plan.splice(4, 0, 'Create a login flow and secure route protection for authenticated screens.');
  }

  plan.push(`Prepare a final handoff for ${projectName} with an estimated implementation roadmap and component breakdown.`);
  return plan;
}

async function extractDesignText({ fileBuffer, fileName, designText = '', mimeType = '' }) {
  if (designText && designText.trim()) return designText.trim();

  if (!fileBuffer || !fileName) return '';
  const lowerName = fileName.toLowerCase();

  if (lowerName.endsWith('.pdf') || mimeType === 'application/pdf') {
    try {
      const data = await pdfParse(fileBuffer);
      return (data.text || '').trim();
    } catch (error) {
      return '';
    }
  }

  try {
    return fileBuffer.toString('utf8').trim();
  } catch (error) {
    return '';
  }
}

async function getLocalLLMInsight({ projectName, description, screens, pages, figmaUrl, fileName, designText }) {
  const useLocalLlm = process.env.USE_LOCAL_LLM === 'true' || !!process.env.LOCAL_LLM_URL || !!process.env.LOCAL_LLM_MODEL;
  if (!useLocalLlm) return null;

  try {
    const endpoint = process.env.LOCAL_LLM_URL || 'http://localhost:11434/api/generate';
    const model = process.env.LOCAL_LLM_MODEL || 'qwen2.5-coder:7b';
    const prompt = `
You are a senior product architect and frontend/backend planner.

Analyze the following design input and return only valid JSON with keys:
- summary
- effort
- apiCount
- uiComponents
- implementationPlan

Project: ${projectName}
Figma URL: ${figmaUrl || 'Not provided'}
Uploaded file: ${fileName || 'Not provided'}
Screens: ${screens}
Pages: ${pages}
Design notes: ${description}
Extracted design content: ${designText || 'No extra design details available'}
`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: { temperature: 0.1 }
      })
    });

    if (!response.ok) return null;

    const data = await response.json();
    const content = data?.response;
    if (!content || typeof content !== 'string') return null;

    const cleaned = content
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    return JSON.parse(cleaned);
  } catch (error) {
    return null;
  }
}

async function getLLMInsight({ projectName, description, screens, pages, figmaUrl, fileName, designText }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey) {
    try {
      const client = new OpenAI({ apiKey });
      const prompt = [
        `Project: ${projectName}`,
        `Figma URL: ${figmaUrl || 'Not provided'}`,
        `Uploaded file: ${fileName || 'Not provided'}`,
        `Screens: ${screens}`,
        `Pages: ${pages}`,
        `Design notes: ${description}`,
        `Extracted design content: ${designText || 'No extra design details available'}`
      ].join('\n');

      const completion = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a senior product architect and frontend/backend planner. Return compact JSON only with keys: summary, effort, apiCount, uiComponents, implementationPlan.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.4,
        response_format: { type: 'json_object' }
      });

      const text = completion.choices?.[0]?.message?.content;
      if (text) return JSON.parse(text);
    } catch (error) {
      // fall through to local fallback
    }
  }

  return getLocalLLMInsight({ projectName, description, screens, pages, figmaUrl, fileName, designText });
}

async function getPdfPageCount(fileBuffer, fileName = '', mimeType = '') {
  const lowerName = (fileName || '').toLowerCase();
  if (!fileBuffer || !(lowerName.endsWith('.pdf') || mimeType === 'application/pdf')) {
    return 0;
  }

  try {
    const data = await pdfParse(fileBuffer);
    return Number(data.numpages) > 0 ? Number(data.numpages) : 1;
  } catch (error) {
    return 1;
  }
}

function inferDesignMetrics({ figmaUrl = '', fileName = '', fileBuffer = null, screens = null, pages = null, mimeType = '' }) {
  const isPdfUpload = Boolean(fileBuffer) && (fileName.toLowerCase().endsWith('.pdf') || mimeType === 'application/pdf');

  if (isPdfUpload) {
    const pdfPages = Number((fileBuffer && fileBuffer.length) ? Math.max(1, Math.ceil(fileBuffer.length / 120000)) : 1);
    return {
      screens: Number(screens) || pdfPages,
      pages: Number(pages) || Math.max(1, Math.ceil(pdfPages / 2))
    };
  }

  if (isValidFigmaUrl(figmaUrl)) {
    return { screens: null, pages: null };
  }

  return { screens: null, pages: null };
}

async function analyzeDesign(input = {}) {
  const figmaUrl = input.figmaUrl || '';
  const projectName = input.projectName || 'Figma design';
  const description = input.description || 'UI dashboard with forms, charts, tables, and settings';
  const screens = input.screens === undefined || input.screens === null || input.screens === '' ? null : Number(input.screens);
  const pages = input.pages === undefined || input.pages === null || input.pages === '' ? null : Number(input.pages);
  const fileName = input.fileName || '';
  const backendPreference = input.backendPreference || 'MERN stack (Node.js + Express + MongoDB)';
  const frontendPreference = input.frontendPreference || 'React.js';
  const databasePreference = input.databasePreference || 'MongoDB';
  const deploymentPreference = input.deploymentPreference || 'AWS';
  const designText = await extractDesignText({
    fileBuffer: input.fileBuffer,
    fileName,
    designText: input.designText || '',
    mimeType: input.mimeType || ''
  });

  const pdfPageCount = await getPdfPageCount(input.fileBuffer, fileName, input.mimeType || '');
  const inferredMetrics = inferDesignMetrics({
    figmaUrl,
    fileName,
    fileBuffer: input.fileBuffer,
    screens: pdfPageCount > 0 ? pdfPageCount : screens,
    pages: pdfPageCount > 0 ? Math.max(1, Math.ceil(pdfPageCount / 2)) : pages,
    mimeType: input.mimeType || ''
  });

  const finalScreens = inferredMetrics.screens;
  const finalPages = inferredMetrics.pages;

  const fallback = {
    effort: estimateEffort({ screens: finalScreens, pages: finalPages, description: `${description} ${designText}` }),
    apiCount: estimateApis({ screens: finalScreens, description: `${description} ${designText}` }).count,
    apis: estimateApis({ screens: finalScreens, description: `${description} ${designText}` }),
    uiComponents: inferUiComponents({ description: `${description} ${designText}`, screens: finalScreens }),
    implementationPlan: buildImplementationPlan({ projectName, description: `${description} ${designText}` })
  };

  const llmData = await getLLMInsight({
    projectName,
    description,
    screens: finalScreens,
    pages: finalPages,
    figmaUrl,
    fileName,
    designText
  });

  const sourceType = fileName ? 'upload' : (isValidFigmaUrl(figmaUrl) ? 'figma-url' : 'manual');

  const summaryText = finalScreens === null || finalPages === null
    ? `The Figma URL is valid, but exact screen and page counts are unavailable without a Figma API token or a PDF upload for ${projectName}.`
    : sourceType === 'upload'
      ? `The ${projectName} design uploaded as a file appears to require a ${fallback.effort.toLowerCase()} implementation, covering ${finalScreens} screens and ${finalPages} primary flows.`
      : sourceType === 'figma-url'
        ? `The ${projectName} Figma design appears to require a ${fallback.effort.toLowerCase()} implementation, covering ${finalScreens} screens and ${finalPages} primary flows.`
        : `The ${projectName} design appears to require a ${fallback.effort.toLowerCase()} implementation, covering ${finalScreens} screens and ${finalPages} primary flows based on the provided design input.`;

  const summary = llmData?.summary || summaryText;

  return {
    projectName,
    figmaUrl,
    preferences: {
      backend: backendPreference,
      frontend: frontendPreference,
      database: databasePreference,
      deployment: deploymentPreference
    },
    source: {
      type: sourceType,
      fileName: fileName || null,
      figmaUrl: figmaUrl || null
    },
    summary,
    screens: finalScreens,
    pages: finalPages,
    effort: finalScreens === null || finalPages === null ? 'Exact estimate unavailable: valid Figma URL received, but no API token or PDF metadata was supplied.' : (llmData?.effort || fallback.effort),
    apis: finalScreens === null || finalPages === null ? { count: 0, types: [] } : (llmData?.apis || fallback.apis),
    apiCount: finalScreens === null || finalPages === null ? 0 : (llmData?.apiCount || fallback.apiCount),
    uiComponents: finalScreens === null || finalPages === null ? [] : (llmData?.uiComponents || fallback.uiComponents),
    implementationPlan: finalScreens === null || finalPages === null ? ['Add a valid Figma API token or upload a PDF to generate a real implementation plan.'] : (llmData?.implementationPlan || fallback.implementationPlan),
    notes: [
      'Use MVC structure to separate routes, controllers, and business logic.',
      'MERN is the default because it is the simplest full-stack setup for dashboard and admin-style UI products.',
      'If the team prefers Nest.js, PostgreSQL, or AWS, the architecture and API design can be adapted without changing the core product flow.',
      'For real Figma extraction, add the Figma API and map frame names, components, and screen metadata into the analysis flow.'
    ]
  };
}

module.exports = {
  analyzeDesign,
  estimateEffort,
  estimateApis,
  inferUiComponents,
  buildImplementationPlan,
  extractDesignText
};
