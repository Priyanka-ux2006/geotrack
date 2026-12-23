/**
 * Secure Backend API Proxy Example (Node.js / Express)
 * Keep all private API keys in .env on the server — never in frontend src/ code.
 *
 * Usage (after installing express):
 *   node server/proxy.example.js
 */

import express from 'express';

const app = express();
const PORT = process.env.PORT || 4000;

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    providers: {
      rail: Boolean(process.env.INDIAN_RAIL_API_KEY),
      flights: Boolean(process.env.AVIATIONSTACK_API_KEY),
      traffic: Boolean(process.env.TOMTOM_API_KEY),
    },
  });
});

app.get('/api/flights/:iata', async (req, res) => {
  const key = process.env.AVIATIONSTACK_API_KEY;
  if (!key) {
    return res.status(501).json({
      error: 'AVIATIONSTACK_API_KEY is not configured on the server.',
      source: 'unconfigured',
    });
  }
  const iata = String(req.params.iata || 'CCU').toUpperCase();
  const url = `http://api.aviationstack.com/v1/flights?access_key=${encodeURIComponent(key)}&dep_iata=${encodeURIComponent(iata)}&limit=15`;
  try {
    const upstream = await fetch(url);
    const data = await upstream.json();
    return res.json({ source: 'live', provider: 'AviationStack', updatedAt: new Date().toISOString(), data });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Upstream flight API error' });
  }
});

app.get('/api/rail/station/:code', async (req, res) => {
  const key = process.env.INDIAN_RAIL_API_KEY;
  if (!key) {
    return res.status(501).json({
      error: 'INDIAN_RAIL_API_KEY is not configured on the server.',
      source: 'unconfigured',
    });
  }
  // Connect your authorized Indian Railways API provider endpoint here.
  return res.json({
    source: 'scheduled_or_live',
    station: String(req.params.code || 'HWH').toUpperCase(),
    updatedAt: new Date().toISOString(),
    note: 'Wire your authorized Indian Railways API provider URL here.',
  });
});

app.listen(PORT, () => {
  console.log(`GeoTrack secure proxy listening on http://localhost:${PORT}`);
});
