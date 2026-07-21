// server/routes/auth.js
const express = require('express');
const { getPool } = require('../db');
const { hashPassword, verifyPassword, signSession, setSessionCookie, clearSessionCookie, requireAuth } = require('../auth');

const router = express.Router();

router.post('/signup', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Email and a password of at least 8 characters are required' });
  }
  try {
    const passwordHash = await hashPassword(password);
    const result = await getPool().query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [email.toLowerCase().trim(), passwordHash]
    );
    const userId = result.rows[0].id;
    setSessionCookie(res, signSession(userId));
    return res.status(201).json({ userId });
  } catch (err) {
    if (err.code === '23505') { // unique_violation
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('[Auth] signup error:', err);
    return res.status(500).json({ error: 'Signup failed' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  try {
    const result = await getPool().query('SELECT id, password_hash FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = result.rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ error: 'Incorrect email or password' });
    }
    setSessionCookie(res, signSession(user.id));
    return res.status(200).json({ userId: user.id });
  } catch (err) {
    console.error('[Auth] login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  return res.status(200).json({ success: true });
});

router.get('/session', requireAuth, (req, res) => {
  return res.status(200).json({ userId: req.userId });
});

module.exports = router;
