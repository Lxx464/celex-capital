# Accounts & Cloud Sync Foundation

**Date:** 2026-07-21
**Scope:** New backend auth/sync layer + Settings "Account" UI. First of five sub-projects toward getquin-inspired features (X-Ray overlap analysis, benchmark comparison, watchlist/alerts, push notifications — each gets its own future spec).
**Files touched:** `server.js`, `docker-compose.yml` (new), `Dockerfile`, `src/App.jsx`, `src/components/SettingsPanel.jsx`, new `src/components/AccountPanel.jsx`, new `src/lib/account.js`, `style.css`, `package.json` (new deps, needs explicit approval per AGENTS.md)
**Design bar:** All new UI follows the Apple-like, understated feel already established (ghost-text status instead of toasts, inline validation, quiet motion) — no new visual language, no new component primitives beyond what `style.css` already defines.

---

## Goal

Add optional user accounts and cloud sync on top of Celex's existing 100%-client-side portfolio tracker, without weakening the local-only experience for anyone who doesn't want an account. This unblocks two later sub-projects (push notifications, watchlist alerts) that need a durable place to store subscriptions per user.

## Non-goals

- No peer/social comparison (dropped earlier in scoping — benchmark-only, against market indices, is a separate future sub-project and does not require accounts).
- No push notifications yet (separate future sub-project; this spec only adds the `alert_subs` table as a placeholder schema for it).
- No multi-portfolio UI, portfolio sharing, or team/collaboration features.
- No password reset flow in v1 (see Open follow-ups).

---

## Architecture

Celex currently deploys as a single Docker image: an Nginx-served static build plus a small Node/Express process (`server.js`) that only handles the feedback-email endpoint, started via `start.sh`. This sub-project extends that same process rather than introducing a separate service:

- **New dependencies** (require explicit approval per AGENTS.md "no new npm packages without approval"): `pg` (Postgres client), `bcrypt` (password hashing), `jsonwebtoken` (session cookies).
- **`docker-compose.yml`** (new) adds a `postgres:16-alpine` service alongside the existing app container, with a named volume for data persistence. The app container gets `DATABASE_URL`, `JWT_SECRET` env vars alongside the existing SMTP ones.
- **Sessions**: signed, httpOnly, `SameSite=Lax` JWT cookie (no client-readable token, no localStorage token — keeps XSS blast radius low). Cookie expiry 30 days, refreshed on activity.
- **`server.js`** gains an `/api/auth/*` route group (signup, login, logout, session-check) and an `/api/portfolio/*` route group (get, upsert), both behind a small auth middleware that verifies the JWT cookie and attaches `req.userId`.
- **Local-only mode is untouched.** Nothing in `App.jsx`'s existing localStorage read/write path changes for users who never create an account.

## Data model

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  holdings JSONB NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EUR',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)  -- single portfolio per account in v1, matches current single-`port_v2` model
);

-- Placeholder for a later sub-project (Watchlist + Push Notifications). Created now so the
-- schema is stable, but no routes/UI read or write this table in this sub-project.
CREATE TABLE alert_subs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticker TEXT NOT NULL,
  condition TEXT NOT NULL,   -- e.g. 'price_above', 'price_below'
  threshold NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

`holdings JSONB` mirrors today's `port_v2` localStorage shape exactly — sync is a direct upload/download of the same object shape the app already produces, so no new serialization or transform layer needs to be built or kept in sync across two representations.

## Auth & sync flow

1. **Settings → Account** gains a new section rendered by `AccountPanel.jsx`: a single sheet with a segmented control (Sign in / Sign up), email + password fields, inline validation (not native browser alerts, not toasts).
2. **Signup**: email + password (min 8 chars, basic strength check client-side before submit) → `POST /api/auth/signup` → bcrypt-hash stored, session cookie set, user is logged in immediately.
3. **First login/signup with existing local holdings present**: an explicit confirm modal — "Sync this portfolio to your account?" with a clear description of what will be uploaded. Never automatic/silent. On confirm, the current `port_v2` object is uploaded once via `POST /api/portfolio`, and the account becomes the source of truth going forward.
4. **Ongoing edits**: once synced, holdings reads/writes go through `/api/portfolio` instead of localStorage directly. A debounce (~2s after last edit) batches writes to avoid hammering the endpoint on every keystroke/import row.
5. **Offline handling**: if a write fails (network down), it falls back to localStorage and a "pending sync" flag; on reconnect, the pending local copy is pushed. Conflict resolution is last-write-wins by `updated_at` — acceptable because each account has exactly one portfolio and no multi-device concurrent-edit story is in scope yet.
6. **Logout**: clears the session cookie and reverts the app to local-only mode. Local data (whatever was last synced, or untouched local edits) stays exactly where it was — no destructive clearing on logout.

## UI/UX

- `AccountPanel` reuses existing tokens only: `cx-input`, `cx-btn`, `cx-card`, `cx-switch` (segmented sign-in/sign-up), no new visual primitives.
- Sync status is quiet ghost-text under the account row — "Synced just now" / "Syncing…" / "Sync pending — offline" — never a toast or banner, consistent with the app's understated tone elsewhere.
- Errors (wrong password, email taken) render inline under the relevant field, not as alerts.
- All new user-facing strings go through `src/lib/translations.js` / `mkT`, no hardcoded text, per AGENTS.md.
- A changelog entry (`src/lib/changelog.js`) is added for this feature with de/en/zh translations before commit, per AGENTS.md.

## Error handling

- Signup with existing email → 409, inline "An account with this email already exists."
- Login with wrong credentials → 401, generic "Incorrect email or password" (no user enumeration).
- Expired/invalid session cookie → silent fallback to local-only mode, no error shown (this is a normal, expected state — e.g. cookie expired after 30 days).
- Postgres unreachable → `/api/portfolio` and `/api/auth/*` return 503; client shows "Account service unavailable — your local data is safe" and continues in local-only mode rather than blocking the app.

## Testing

- Playwright: signup → sync confirm modal → logout → login on a "fresh" session → holdings still present.
- Playwright: reject sync confirm modal → local holdings remain local-only, no account holdings created.
- Server-level tests (or manual curl checks, matching the project's current lack of a server test suite) for: duplicate signup, wrong password, expired cookie fallback.
- Manual check: kill the Postgres container mid-session, confirm the app degrades to local-only mode without crashing.

## Open follow-ups (explicitly out of scope here)

- Password reset (needs an email-based token flow — natural follow-up once this lands, reusing the existing SMTP config).
- Push notifications (separate sub-project; `alert_subs` table exists but unused until then).
- Watchlist UI (separate sub-project; client-side data model can be built independently of accounts, then wired to `alert_subs` later).
- Portfolio X-Ray / overlap analysis and Benchmark comparison (separate sub-projects; pure client-side compute, no dependency on this work).
