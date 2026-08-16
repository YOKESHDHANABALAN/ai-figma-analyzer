const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeDesign } = require('../app/services/analysisService');

test('analyzeDesign returns effort, APIs, UI components, and plan', async () => {
  const result = await analyzeDesign({
    figmaUrl: 'https://www.figma.com/file/abc123/demo-dashboard',
    projectName: 'Admin Dashboard',
    description: 'Analytics dashboard with login, tables, charts, filters, and settings',
    screens: 8,
    pages: 2
  });

  assert.ok(result.summary);
  assert.ok(result.effort);
  assert.ok(Array.isArray(result.uiComponents));
  assert.ok(result.uiComponents.length > 0);
  assert.ok(result.apis && typeof result.apis.count === 'number');
  assert.ok(Array.isArray(result.implementationPlan));
  assert.ok(result.implementationPlan.length > 0);
});

test('analyzeDesign does not invent default screen or page counts without a real source', async () => {
  const result = await analyzeDesign({
    projectName: 'Portfolio Template',
    description: 'Portfolio page with hero section, projects, contact form, and resume download'
  });

  assert.equal(result.screens, null);
  assert.equal(result.pages, null);
  assert.ok(result.summary.toLowerCase().includes('not enough') || result.summary.toLowerCase().includes('need') || result.summary.toLowerCase().includes('provide'));
});

test('analyzeDesign rejects malformed Figma URLs and does not estimate from fake source data', async () => {
  const result = await analyzeDesign({
    figmaUrl: 'https://wwwhttps://www.figma.com/design/abc123/demo-dashboard',
    projectName: 'Bad Figma URL Test',
    description: 'Dashboard with filters and charts'
  });

  assert.equal(result.screens, null);
  assert.equal(result.pages, null);
  assert.ok(result.summary.toLowerCase().includes('valid figma url') || result.summary.toLowerCase().includes('need a valid figma url') || result.summary.toLowerCase().includes('provide a valid figma url'));
});
