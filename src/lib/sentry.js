import * as Sentry from '@sentry/react';
import { filterSentryEvent } from '../../server/sentry-event.mjs';
import { APP_VERSION } from '../data/version';

const dsn = import.meta.env.VITE_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    // Always the shipped version: a release pinned on the deploy host went
    // stale (every event after v108 was filed under v108).
    release: `celex-tracker@${APP_VERSION}`,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    // Sentry 11 dropped sendDefaultPii and collects user info by default, which
    // asks Sentry to store the sender's IP address with each event.
    dataCollection: { userInfo: false },
    sendClientReports: false,
    autoSessionTracking: false,
    tracesSampleRate: 0,
    defaultIntegrations: false,
    integrations: [Sentry.globalHandlersIntegration()],
    beforeSend: filterSentryEvent,
  });
}

export function reportException(error) {
  if (dsn) Sentry.captureException(error);
}
