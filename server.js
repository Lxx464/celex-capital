const express = require('express');
const nodemailer = require('nodemailer');
const cookieParser = require('cookie-parser');
const { initSchema } = require('./server/db');
const authRoutes = require('./server/routes/auth');
const portfolioRoutes = require('./server/routes/portfolio');

const app = express();
app.use(express.json());

app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.use('/api/portfolio', portfolioRoutes);

initSchema().catch(err => console.error('[Server] Schema init failed:', err));

const PORT = process.env.PORT || 3000;

// Log configuration status on startup
const hasSmtpConfig = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.FEEDBACK_TO;
if (!hasSmtpConfig) {
  console.warn('[Feedback Server] Warning: Missing SMTP configuration environment variables (SMTP_HOST, SMTP_USER, SMTP_PASS, FEEDBACK_TO). Direct submissions will fail.');
} else {
  console.log('[Feedback Server] SMTP configuration found.');
}

app.post('/api/feedback', async (req, res) => {
  const { category, email, message, systemInfo, rawBody } = req.body;

  if (!message || !category) {
    return res.status(400).json({ error: 'Message and category are required' });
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
      text: rawBody || `Category: ${category}\nEmail: ${email}\n\nMessage:\n${message}\n\nSystem Info:\n${JSON.stringify(systemInfo, null, 2)}`
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('[Feedback Server] Email sent successfully:', info.messageId);
    
    return res.status(200).json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error('[Feedback Server] Error sending email:', error);
    return res.status(500).json({ error: 'Failed to send feedback email: ' + error.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Feedback Server] Listening on port ${PORT}`);
});
