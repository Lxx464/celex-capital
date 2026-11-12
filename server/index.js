const { reportException, setupErrorHandler } = require('./sentry.cjs');
const express = require('express');
const nodemailer = require('nodemailer');

let stitchClientPromise;
function getStitch() {
  if (!stitchClientPromise) {
    stitchClientPromise = import('@google/stitch-sdk').then(({ stitch }) => stitch);
  }
  return stitchClientPromise;
}

const app = express();
app.disable('x-powered-by');
// The only client payload is a short feedback form; 32 KB is generous.
app.use(express.json({ limit: '32kb' }));

/**
 * Feedback goes out as email, so a flood costs real inbox space and
 * SMTP reputation. Per-IP sliding window, in memory — this is a single
 * container behind nginx, so that is enough.
 */
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, max: 5 };
const feedbackHits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const hits = (feedbackHits.get(ip) || []).filter(t => now - t < RATE_LIMIT.windowMs);
  if (hits.length >= RATE_LIMIT.max) { feedbackHits.set(ip, hits); return true; }
  hits.push(now);
  feedbackHits.set(ip, hits);
  if (feedbackHits.size > 10000) feedbackHits.clear();   // never grow unbounded
  return false;
}

/**
 * nginx resolves the real visitor (real_ip, deploy/nginx.conf) and passes it
 * as X-Real-IP. Never read X-Forwarded-For here: its first entry is
 * whatever the visitor sent, so it would let anyone dodge the rate limit.
 */
const clientIp = req => req.headers['x-real-ip'] || req.socket.remoteAddress || 'unknown';

const CATEGORIES = new Set(['bug', 'feature', 'question', 'other']);
const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
// Strip control characters (keeps \n and \t for the message body), cap length.
const clip = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').slice(0, max) : '');

const PORT = process.env.PORT || 3000;

// Log configuration status on startup
const hasSmtpConfig = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.FEEDBACK_TO;
if (!hasSmtpConfig) {
  console.warn('[Feedback Server] Warning: Missing SMTP configuration environment variables (SMTP_HOST, SMTP_USER, SMTP_PASS, FEEDBACK_TO). Direct submissions will fail.');
} else {
  console.log('[Feedback Server] SMTP configuration found.');
}

app.post('/api/feedback', async (req, res) => {
  if (rateLimited(clientIp(req))) {
    return res.status(429).json({ error: 'Too many submissions. Please try again later.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const category = clip(body.category, 32).toLowerCase();
  const message = clip(body.message, 5000).trim();
  const email = clip(body.email, 254).trim();
  const rawBody = clip(body.rawBody, 8000);
  const systemInfo = body.systemInfo && typeof body.systemInfo === 'object'
    ? JSON.stringify(body.systemInfo, null, 2).slice(0, 2000) : '';

  if (!message || !CATEGORIES.has(category)) {
    return res.status(400).json({ error: 'Message and category are required' });
  }
  if (email && email !== 'Not provided' && !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.FEEDBACK_TO) {
    console.error('[Feedback Server] Cannot send email: SMTP variables are missing.');
    return res.status(503).json({ error: 'Feedback service is not fully configured on the server.' });
  }

  try {
    const isSecure = process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465';
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: isSecure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        // Do not fail on invalid certificates if requested
        rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED !== 'false'
      }
    });

    const mailOptions = {
      from: `"${process.env.SMTP_FROM_NAME || 'Celex Feedback'}" <${process.env.SMTP_USER}>`,
      to: process.env.FEEDBACK_TO,
      replyTo: email && email !== 'Not provided' ? email : undefined,
      subject: `[Celex Feedback] [${category.toUpperCase()}]`,
      text: rawBody || `Category: ${category}\nEmail: ${email}\n\nMessage:\n${message}\n\nSystem Info:\n${systemInfo}`
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('[Feedback Server] Email sent successfully:', info.messageId);
    
    return res.status(200).json({ success: true, messageId: info.messageId });
  } catch (error) {
    reportException(new Error('Feedback delivery failed', { cause: error }));
    console.error('[Feedback Server] Error sending email:', error);
    // Never echo SMTP internals to the client.
    return res.status(500).json({ error: 'Failed to send feedback email.' });
  }
});

// Internal tool, not routed by nginx. Still rate limited and length-capped,
// since every call spends Stitch API quota.
app.post('/api/stitch/generate', async (req, res) => {
  if (rateLimited('stitch:' + clientIp(req))) {
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const prompt = clip(body.prompt, 4000).trim();
  const projectName = clip(body.projectName, 100).trim();

  if (!prompt) {
    return res.status(400).json({ error: 'prompt is required' });
  }

  if (!process.env.STITCH_API_KEY) {
    console.error('[Stitch] Cannot generate: STITCH_API_KEY is missing.');
    return res.status(503).json({ error: 'Stitch integration is not configured on the server.' });
  }

  try {
    const stitch = await getStitch();
    const project = await stitch.createProject(projectName || 'Celex UI');
    const screen = await project.generate(prompt);
    const [html, imageUrl] = await Promise.all([screen.getHtml(), screen.getImage()]);

    return res.status(200).json({ html, imageUrl });
  } catch (error) {
    reportException(new Error('Screen generation failed', { cause: error }));
    console.error('[Stitch] Error generating screen:', error);
    return res.status(500).json({ error: 'Failed to generate Stitch screen.' });
  }
});

setupErrorHandler(app);

// Only nginx in the same container talks to this server; binding to
// loopback keeps it unreachable from other containers on the Docker network.
const HOST = process.env.HOST || '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`[Feedback Server] Listening on ${HOST}:${PORT}`);
});
