const { analyzeDesign } = require('../services/analysisService');

async function createAnalysis(req, res) {
  try {
    const file = req.file || null;
    const figmaUrl = '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const screensRaw = req.body.screens;
    const pagesRaw = req.body.pages;
    const screens = screensRaw === undefined || screensRaw === null || screensRaw === '' ? null : Number(screensRaw);
    const pages = pagesRaw === undefined || pagesRaw === null || pagesRaw === '' ? null : Number(pagesRaw);

    if (!file) {
      return res.status(400).json({
        success: false,
        message: 'PDF upload is required.'
      });
    }

    if (file.mimetype !== 'application/pdf' && !file.originalname.toLowerCase().endsWith('.pdf')) {
      return res.status(400).json({
        success: false,
        message: 'Only PDF files are accepted.'
      });
    }

    const result = await analyzeDesign({
      figmaUrl,
      projectName: req.body.projectName,
      description: description || 'Design review for UI implementation planning.',
      screens,
      pages,
      designText: req.body.designText || '',
      fileName: file ? file.originalname : '',
      fileBuffer: file ? file.buffer : null,
      mimeType: file ? file.mimetype : '',
      backendPreference: req.body.backendPreference || 'MERN stack (Node.js + Express + MongoDB)',
      frontendPreference: req.body.frontendPreference || 'React.js',
      databasePreference: req.body.databasePreference || 'MongoDB',
      deploymentPreference: req.body.deploymentPreference || 'AWS'
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, data: result });
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ success: false, message: error.message });
  }
}

function renderHome(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(require('path').join(__dirname, '../../public/index.html'));
}

module.exports = {
  createAnalysis,
  renderHome
};
