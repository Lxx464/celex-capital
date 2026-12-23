const Sentry = require('@sentry/node');
const fs = require('node:fs');
const path = require('node:path');
const { filterSentryEvent } = require('./sentry-event.mjs');

// Same release name as the frontend (`celex-tracker@<APP_VERSION>`), read from
// the one place the version lives. The Dockerfile copies that file into the
// runtime image. A release pinned on the deploy host went stale before.
function appRelease() {
  try {
    const src = fs.readFileSync(path.join(__dirname, '../src/data/version.js'), 'utf8');
    const m = src.match(/APP_VERSION\s*=\s*'([^']+)'/);
    return m ? `celex-tracker@${m[1]}` : undefined;
  } catch {
    return undefined;
  }
}

const enabled = Boolean(process.env.SENTRY_DSN);

if (enabled) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT || 'production',
    release: appRelease(),
    // Sentry 11 dropped sendDefaultPii and collects user info by default, which
    // asks Sentry to store the sender's IP address with each event.
    dataCollection: { userInfo: false },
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
