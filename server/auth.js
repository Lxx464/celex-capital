// server/auth.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'celex_session';
const SESSION_DAYS = 30;

async function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function signSession(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: `${SESSION_DAYS}d` });
}

function verifySessionToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME);
}

function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  const session = token ? verifySessionToken(token) : null;
  req.userId = session ? session.userId : null;
  next();
}

module.exports = {
  COOKIE_NAME,
  hashPassword,
  verifyPassword,
  signSession,
  verifySessionToken,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
};
