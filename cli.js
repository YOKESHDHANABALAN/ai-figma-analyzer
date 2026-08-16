#!/usr/bin/env node
process.noDeprecation = true;

const fs = require('fs');
const readline = require('readline');
const { analyzeDesign } = require('./app/services/analysisService');

function askQuestion(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  console.log('\nAI Figma Analyzer CLI\n');

  const projectName = await askQuestion(rl, 'Project name: ');
  const pdfPath = await askQuestion(rl, 'PDF file path: ');
  const figmaUrl = await askQuestion(rl, 'Figma URL (optional, press Enter to skip): ');
  const description = await askQuestion(rl, 'Design description: ');

  rl.close();

  if (!projectName) {
    throw new Error('Project name is required.');
  }

  if (!pdfPath) {
    throw new Error('PDF file path is required.');
  }

  if (!fs.existsSync(pdfPath)) {
    throw new Error(`PDF file not found: ${pdfPath}`);
  }

  const buffer = fs.readFileSync(pdfPath);
  const fileName = pdfPath.split(/[\\/]/).pop();

  if (!fileName.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only PDF files are supported in the CLI.');
  }

  const input = {
    projectName,
    figmaUrl: figmaUrl || '',
    description,
    fileName,
    fileBuffer: buffer,
    mimeType: 'application/pdf'
  };

  const result = await analyzeDesign(input);

  console.log('\nProject:', input.projectName);
  console.log('Summary:', result.summary);
  console.log('\nEffort estimate:', result.effort);
  console.log('\nAPI estimate:', JSON.stringify(result.apis, null, 2));
  console.log('\nUI components:');
  if (!result.uiComponents || result.uiComponents.length === 0) {
    console.log('None available.');
  } else {
    result.uiComponents.forEach((item, index) => console.log(`${index + 1}. ${item}`));
  }
  console.log('\nImplementation plan:');
  if (!result.implementationPlan || result.implementationPlan.length === 0) {
    console.log('No plan available.');
  } else {
    result.implementationPlan.forEach((item, index) => console.log(`${index + 1}. ${item}`));
  }
}

main().catch((error) => {
  console.error('\nCLI error:', error.message);
  process.exit(1);
});
