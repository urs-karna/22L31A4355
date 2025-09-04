const express = require('express');
const geoip = require('geoip-lite');
const cors = require('cors');

const app = express();

// Configure CORS explicitly to allow requests from frontend
app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  credentials: false,
}));

// Handle preflight requests for all routes
app.options('*', cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

app.use(express.json());

const loggingMiddleware = require('./loggingMiddleware');
app.use(loggingMiddleware);

const urls = {};

function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

function generateShortcode() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  if (urls[code]) return generateShortcode();
  return code;
}

app.post('/shorturls', (req, res) => {
  const { url, validity, shortcode } = req.body;
  if (!url || !isValidUrl(url)) {
    return res.status(400).json({ error: 'Invalid URL format' });
  }
  let validityMin = 30;
  if (validity !== undefined) {
    validityMin = parseInt(validity);
    if (isNaN(validityMin) || validityMin <= 0) {
      return res.status(400).json({ error: 'Validity must be a positive integer' });
    }
  }
  let sc = shortcode;
  if (sc) {
    if (!/^[a-zA-Z0-9]+$/.test(sc)) {
      return res.status(400).json({ error: 'Shortcode must be alphanumeric' });
    }
    if (urls[sc]) {
      return res.status(409).json({ error: 'Shortcode already in use' });
    }
  } else {
    sc = generateShortcode();
  }
  const now = new Date();
  const creation = now.toISOString();
  const expiryDate = new Date(now.getTime() + validityMin * 60 * 1000);
  const expiry = expiryDate.toISOString();
  urls[sc] = {
    original: url,
    creation,
    expiry,
    clicks: [],
  };
  const shortLink = `http://${req.headers.host}/${sc}`;
  res.status(201).json({ shortLink, expiry });
});

app.get('/shorturls/:shortcode', (req, res) => {
  const sc = req.params.shortcode;
  const entry = urls[sc];
  if (!entry) {
    return res.status(404).json({ error: 'Shortcode not found' });
  }
  if (new Date(entry.expiry) < new Date()) {
    return res.status(410).json({ error: 'Link has expired' });
  }
  res.json({
    totalClicks: entry.clicks.length,
    originalUrl: entry.original,
    creationDate: entry.creation,
    expiryDate: entry.expiry,
    clicks: entry.clicks,
  });
});

app.get('/:shortcode', (req, res) => {
  const sc = req.params.shortcode;
  const entry = urls[sc];
  if (!entry) {
    return res.status(404).json({ error: 'Shortcode not found' });
  }
  if (new Date(entry.expiry) < new Date()) {
    return res.status(410).json({ error: 'Link has expired' });
  }
  const ip = req.ip;
  const geo = geoip.lookup(ip) || { country: 'Unknown' };
  const source = req.headers.referer || 'Unknown';
  const timestamp = new Date().toISOString();
  entry.clicks.push({
    timestamp,
    source,
    location: geo.country,
  });
  res.redirect(302, entry.original);
});

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});