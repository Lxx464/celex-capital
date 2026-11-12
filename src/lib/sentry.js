import * as Sentry from '@sentry/react';
import { filterSentryEvent } from '../../server/sentry-event.mjs';
import { APP_VERSION } from '../data/changelog';

const dsn = import.meta.env.VITE_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    release: import.meta.env.VITE_SENTRY_RELEASE || `celex-tracker@${APP_VERSION}`,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    sendDefaultPii: false,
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
