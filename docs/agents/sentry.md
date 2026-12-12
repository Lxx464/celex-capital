# Sentry error monitoring

Status (2026-11-29): error capture works and is privacy-filtered. **Source map integration is incomplete**:
no source maps are generated or uploaded yet, so frontend stack traces in Sentry stay minified. Do not
mark it done before the checklist at the end passes.

## What exists
- Frontend: `src/lib/sentry.js` (`@sentry/react`, only the global error handlers, no tracing, no sessions,
  `sendDefaultPii: false`). Active only when `VITE_SENTRY_DSN` is set at build time.
- Backend: `server/sentry.cjs` (`@sentry/node`), active only when `SENTRY_DSN` is set at runtime.
- Both pass events through `filterSentryEvent` (`server/sentry-event.mjs`) in `beforeSend`.
- Sentry organisation and projects (`celex-tracker-frontend`, `celex-tracker-backend`) are in the EU/DE
  region; the ingest host is whitelisted in `deploy/security-headers.conf` (CSP `connect-src`).
- Release name: always `celex-tracker@<APP_VERSION>` in both frontend and backend (since v123). The
  backend reads `src/data/version.js`, which the Dockerfile copies into the runtime image.
  `VITE_SENTRY_RELEASE` / `SENTRY_RELEASE` are no longer read: a hash pinned on the deploy host had
  filed every event after v108 under v108.

## Privacy model of the filter (allow-list)
The event is rebuilt from scratch; everything not listed below is dropped.
- Event: `event_id`, `timestamp`, `platform`, `level`, `environment`, `release`, `exception`, `debug_meta`.
- Exception: `type` (only known error classes, otherwise `Error`) and the fixed text `Application exception`.
  The real message is never sent.
- Frames: `filename`, integer `lineno`/`colno`, `in_app`. A frame survives only if its path ends in a
  known location (`assets/*.js`, `src/…`, `server/index.js`, `node_modules/<pkg>/…`); the prefix before
  that location (host, home directory, container path) and any query string or hash is cut off. Frames
  from Node internals or unknown files are dropped; an event without any kept frame is not sent.
- `node_modules` frames exist so that an error thrown inside a dependency still reaches Sentry (before,
  such events were silently discarded). They are marked `in_app: false` and carry only the path below the
  innermost `node_modules` (package name and file). Nothing above it is sent, so a user or project folder
  such as `~/src/<project>/node_modules/…` cannot leak; frames in other layouts (e.g. Windows paths) are dropped.
- Attachments are cleared. Request, user, breadcrumbs, tags, extras, contexts, SDK info are not sent.

## Debug IDs
Sentry links a minified file to its source map through a debug ID. The SDK puts it in
`debug_meta.images[] = { type: 'sourcemap', code_file, debug_id }`; `code_file` is the frame's file name.
The filter forwards exactly these three fields, only for images that
- have `type: 'sourcemap'` and a UUID-shaped `debug_id` (lower-cased),
- belong to a frame that was kept, and
- are normalised like the frame: `code_file` equals the frame's `filename` (`app:///assets/<file>.js`).

Malformed or missing metadata is ignored; the error itself is still reported. Debug IDs only appear once
a build injects them (phase 2). Checked against `@sentry/react` 11.12.0 by feeding a fake `_sentryDebugIds`
entry and a stack through the real SDK and the filter.

## Source maps must not be public
- `vite.config.mjs` does not set `build.sourcemap`, so none are emitted.
- `deploy/nginx.conf` answers every `*.map` with 404 (`location ~* \.map$`). Without it the SPA fallback
  returned 200 for any such path. CI checks this in the container smoke test.

## Secrets and build context
- `.gitignore` covers `.env`, `.env.local` and `.env.sentry-build-plugin` (the file the Sentry build plugin
  reads its auth token from).
- `.dockerignore` excludes `.env` and `.env.*` and keeps `.env.example`. **Check before the next deploy:**
  if the deploy host relies on a `.env` file being copied into the image build to supply `VITE_SENTRY_*`
  values (instead of passing them as build args), the frontend DSN will be empty after the change and
  monitoring is silently off. Verify the DSN and release in the deployed JavaScript afterwards.

## Tests
- `npm run test:unit` runs `server/**/*.test.mjs` with `node --test` (no extra dependency). CI runs it in
  the `verify` job right after lint.
- Covered: allow-listed fields, valid / missing / malformed debug metadata, matching of `code_file` and
  frame, query strings, de-duplication, no personal data in any field, dependency frames.

## Phase 2 checklist (source map upload) — open
Prerequisites that are not done: no plugin installed, no auth token, no deploy-host change.
- [ ] Decide to proceed (the original source code is uploaded to Sentry; update the privacy text).
- [ ] Install the Sentry bundler plugin (current docs name: `@sentry/bundler-plugins`; the older package
      was `@sentry/vite-plugin`, confirm with `npm view` before installing). Place it last in `plugins`.
- [ ] `build.sourcemap: 'hidden'`, `sourcemaps.filesToDeleteAfterUpload`, `release.name` equal to the SDK
      release, `telemetry: false`, and a build that still succeeds without a token.
- [ ] Organisation auth token with minimal rights, only on the deploy host, handed to the build as a
      BuildKit secret (never a build `ARG`/`ENV`, which shows up in `docker history`).
- [ ] Confirm whether the EU region needs `url` / `SENTRY_URL` (`https://de.sentry.io`).
- [ ] Document the build arguments and the release name used on the deploy host (they are not in this repo).
- [ ] Done only when: the upload succeeded, a test error from the deployed site shows readable source
      frames in Sentry (event carries `debug_meta`), and `https://celexstrategy.com/assets/*.js.map`
      returns 404.
