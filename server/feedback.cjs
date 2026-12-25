// Public, unauthenticated feedback endpoint. Only explicitly configured deployments send mail.
const fs = require('node:fs');
const path = require('node:path');
const CATEGORIES = new Set(['bug', 'feature', 'question', 'other']);
const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const clip = (v, max) => typeof v === 'string'
  ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').slice(0, max) : '';
const META = { userAgent: 300, screen: 40, language: 20, currency: 12, theme: 20 };

function config(env) {
  let password = env.SMTP_PASS;
  if (env.SMTP_PASS_FILE) {
    try { password = fs.readFileSync(env.SMTP_PASS_FILE, 'utf8').trim(); }
    catch { return null; }
  }
  const from = (env.SMTP_FROM_ADDRESS || env.SMTP_USER || '').trim();
  const to = (env.FEEDBACK_TO || '').trim();
  if (env.FEEDBACK_DIRECT_ENABLED !== 'true' || !env.SMTP_HOST || !env.SMTP_USER ||
      !password || !env.FEEDBACK_BUDGET_DIR || !path.isAbsolute(env.FEEDBACK_BUDGET_DIR) ||
      !EMAIL_RE.test(from) || !EMAIL_RE.test(to)) return null;
  const port = Number(env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const secure = env.SMTP_SECURE === 'true' || port === 465 || port === 2465;
  return { from, to, transport: {
    host: env.SMTP_HOST, port, secure, requireTLS: !secure,
    auth: { user: env.SMTP_USER, pass: password },
    tls: { rejectUnauthorized: true },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  } };
}

function createFeedbackHandler({ env = process.env, createTransport, now = Date.now, onError = () => {}, onSent = () => {} }) {
  const hits = new Map();
  // Never send more than 30 attempts per UTC day. Exclusive file creation
  // reserves each slot atomically across process/container restarts and workers.
  const dayLimit = Math.floor(Math.min(30, Math.max(1, Number(env.FEEDBACK_DAILY_LIMIT) || 30)));

  return async function feedback(req, res) {
    const cfg = config(env);
    if (!cfg) return res.status(503).json({ error: 'Feedback service unavailable.' });
    if (!req.is('application/json')) return res.status(415).json({ error: 'JSON required.' });
    if (req.headers['sec-fetch-site'] === 'cross-site') return res.status(403).json({ error: 'Cross-site request rejected.' });

    const current = now();
    const ip = req.headers['x-real-ip'] || req.socket.remoteAddress || 'unknown';
    const recent = (hits.get(ip) || []).filter(t => current - t < 10 * 60 * 1000);
    if (recent.length >= 5) return res.status(429).json({ error: 'Too many submissions.' });
    if (!hits.has(ip) && hits.size >= 10000) {
      for (const [key, values] of hits) {
        if (values.every(t => current - t >= 10 * 60 * 1000)) hits.delete(key);
      }
      if (hits.size >= 10000) return res.status(429).json({ error: 'Too many submissions.' });
    }
    hits.set(ip, [...recent, current]);

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const category = clip(body.category, 32).toLowerCase();
    const message = clip(body.message, 5000).trim();
    const email = clip(body.email, 254).trim();
    if (!message || !CATEGORIES.has(category) || body.message.length > 5000 ||
        (email && email !== 'Not provided' && (!EMAIL_RE.test(email) || body.email.length > 254))) {
      return res.status(400).json({ error: 'Invalid feedback.' });
    }
    const meta = [];
    if (body.systemInfo && typeof body.systemInfo === 'object') {
      for (const [key, length] of Object.entries(META)) {
        const value = clip(body.systemInfo[key], length).replace(/[\r\n\t]/g, ' ').trim();
        if (value) meta.push(key + ': ' + value);
      }
    }
    // Never use arbitrary rawBody, recipients, headers or HTML from the browser.
    const text = 'Category: ' + category + '\nEmail: ' + (email || 'Not provided') +
      '\n\nMessage:\n' + message + (meta.length ? '\n\nSystem information:\n' + meta.join('\n') : '');
    const nextDay = new Date(current).toISOString().slice(0, 10);
    let reserved = false;
    try {
      for (let slot = 1; slot <= dayLimit; slot += 1) {
        try {
          const fd = fs.openSync(path.join(env.FEEDBACK_BUDGET_DIR, nextDay + '-' + slot), 'wx', 0o600);
          fs.closeSync(fd);
          reserved = true;
          break;
        } catch (error) {
          if (error.code !== 'EEXIST') throw error;
        }
      }
    } catch {
      onError();
      return res.status(503).json({ error: 'Feedback temporarily unavailable.' });
    }
    // Count unsuccessful and uncertain sends, too, without storing feedback contents.
    if (!reserved) return res.status(429).json({ error: 'Feedback temporarily unavailable.' });

    try {
      const transport = createTransport(cfg.transport);
      const info = await transport.sendMail({
        from: { name: env.SMTP_FROM_NAME || 'Celex Feedback', address: cfg.from },
        to: cfg.to,
        replyTo: email && email !== 'Not provided' ? email : undefined,
        subject: '[Celex Feedback] [' + category.toUpperCase() + ']',
        text,
      });
      if (!info.accepted?.length || info.rejected?.length) throw new Error('SMTP recipient not accepted');
      onSent(info.messageId);
      return res.status(200).json({ success: true });
    } catch {
      // Do not log SMTP error objects, addresses, message bodies, or credentials.
      onError();
      return res.status(502).json({ error: 'Feedback delivery not confirmed.' });
    }
  };
}
module.exports = { createFeedbackHandler, config };
