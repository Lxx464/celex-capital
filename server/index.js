const { reportException, setupErrorHandler } = require('./sentry.cjs');
const express = require('express');
const nodemailer = require('nodemailer');
const { createFeedbackHandler, config } = require('./feedback.cjs');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

console.log('[Feedback Server] Direct delivery ' + (config(process.env) ? 'configured' : 'disabled'));
app.post('/api/feedback', createFeedbackHandler({
  createTransport: options => nodemailer.createTransport(options),
  onSent: id => console.log('[Feedback Server] SMTP accepted:', id),
  onError: () => {
    reportException(new Error('Feedback delivery not confirmed'));
    console.error('[Feedback Server] SMTP delivery not confirmed');
  },
}));

setupErrorHandler(app);
// Only nginx in the same container talks to this server.
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log('[Feedback Server] Listening on ' + HOST + ':' + PORT);
});
