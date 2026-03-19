const express = require('express');
const morgan  = require('morgan');
const path    = require('path');
require('dotenv').config();

const app = express();

// CORS — tüm originlere, tüm metodlara izin ver (geliştirme ortamı)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/outputs', express.static(path.join(__dirname, 'outputs')));

app.use('/api/turbine',    require('./routes/turbine'));
app.use('/api/generator',  require('./routes/generator'));
app.use('/api/excitation', require('./routes/excitation'));
app.use('/api/transformer',require('./routes/transformer'));
app.use('/api/insulation', require('./routes/insulation'));
app.use('/api/auxiliary',  require('./routes/auxiliary'));
app.use('/api/governor',   require('./routes/governor'));
app.use('/api/export',     require('./routes/export'));
app.use('/api/project',    require('./routes/project'));
app.use('/api/drafttube',  require('./routes/draftTube'));
app.use('/api/spiralcase', require('./routes/spiralCase'));
app.use('/api/powerhouse', require('./routes/powerhouse'));
app.use('/api/intake',     require('./routes/intake'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '2.0.0' });
});

app.use((err, req, res, next) => {
  console.error('[HATA]', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Sunucu hatası' });
});

const PORT = parseInt(process.env.PORT || '5000', 10);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`HES Backend v2.0  →  http://localhost:${PORT}/api/health`);
});

module.exports = app;
