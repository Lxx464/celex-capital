// server/routes/portfolio.js
const express = require('express');
const { getPool } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'Not signed in' });
  try {
    const result = await getPool().query(
      'SELECT holdings, currency, updated_at FROM portfolios WHERE user_id = $1',
      [req.userId]
    );
    if (!result.rows[0]) return res.status(200).json(null);
    const row = result.rows[0];
    return res.status(200).json({ holdings: row.holdings, currency: row.currency, updatedAt: row.updated_at });
  } catch (err) {
    console.error('[Portfolio] get error:', err);
    return res.status(500).json({ error: 'Failed to load portfolio' });
  }
});

router.put('/', requireAuth, async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'Not signed in' });
  const { holdings, currency } = req.body;
  if (!holdings) return res.status(400).json({ error: 'holdings is required' });
  try {
    const result = await getPool().query(
      `INSERT INTO portfolios (user_id, holdings, currency, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (user_id) DO UPDATE SET holdings = $2, currency = $3, updated_at = now()
       RETURNING updated_at`,
      [req.userId, JSON.stringify(holdings), currency || 'EUR']
    );
    return res.status(200).json({ updatedAt: result.rows[0].updated_at });
  } catch (err) {
    console.error('[Portfolio] put error:', err);
    return res.status(500).json({ error: 'Failed to save portfolio' });
  }
});

module.exports = router;
