const express = require('express');
const multer = require('multer');
const { createAnalysis, renderHome } = require('../controllers/analysisController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', renderHome);
router.post('/api/analyze', upload.single('designFile'), createAnalysis);

module.exports = router;
