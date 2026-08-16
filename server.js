require('dotenv').config();
const express = require('express');
const path = require('path');
const router = require('./app/routes/index');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/', router);

app.listen(port, () => {
  console.log(`AI Figma Analyzer running on http://localhost:${port}`);
});

module.exports = app;
