const Sentry = require('@sentry/node');
const { filterSentryEvent } = require('./sentry-event.mjs');

const enabled = Boolean(process.env.SENTRY_DSN);

if (enabled) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT || 'production',
    release: process.env.SENTRY_RELEASE,
    sendDefaultPii: false,
    sendClientReports: false,
    tracesSampleRate: 0,
    autoSessionTracking: false,
    beforeSend: filterSentryEvent,
  });
}

function reportException(error) {
  if (enabled) Sentry.captureException(error);
}

function setupErrorHandler(app) {
  if (enabled) Sentry.setupExpressErrorHandler(app);
}

module.exports = { reportException, setupErrorHandler };
