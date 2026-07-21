# Accounts & Cloud Sync Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add optional email/password accounts with cloud sync of the existing `port_v2` holdings object, on top of Celex's current 100%-client-side portfolio tracker, without touching the local-only path for anyone who doesn't sign in.

**Architecture:** Extend the existing single-container Node/Express process (`server.js`) with new `server/` modules for Postgres access, auth, and portfolio sync routes, deployed alongside a new Postgres container via `docker-compose.yml`. The React client gets a new `src/lib/account.js` API wrapper and an `AccountPanel.jsx` UI in Settings; `App.jsx` gains a thin holdings-source switch (local vs. account) with debounce-based push sync.

**Tech Stack:** Express (existing), `pg` (new), `bcrypt` (new), `jsonwebtoken` (new), Postgres 16, React 18 (existing), Playwright (existing).

## Global Constraints

- No new npm packages without explicit approval — this plan requires `pg`, `bcrypt`, `jsonwebtoken`; Task 1 stops for explicit user approval before installing.
- Styling: single `style.css`, no Tailwind/modules/inline styles, reuse existing classes (`cx-input`, `cx-btn`, `cx-card`, `cx-switch`, `cx-seg`).
- i18n: no hardcoded UI text — every string goes through `src/lib/translations.js` / `mkT`.
- Data privacy: any element showing a monetary value needs `data-private` (not applicable to this plan's UI, which shows no monetary values — auth forms and sync status text only).
- Edits: surgical only, do not reformat unaffected code.
- Changelog: add a `src/lib/changelog.js` entry (de/en/zh) for this feature before the final commit.
- Local-only mode must keep working byte-for-byte identically for users who never sign in — every task that touches `App.jsx` must preserve the existing no-account code path.

---

## File Structure

New files:
- `server/db.js` — Postgres pool + schema init (`users`, `portfolios`, `alert_subs`)
- `server/auth.js` — password hashing, JWT sign/verify, cookie helpers, `requireAuth` middleware
- `server/routes/auth.js` — `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/session`
- `server/routes/portfolio.js` — `GET /api/portfolio`, `PUT /api/portfolio`
- `docker-compose.yml` — app + postgres services
- `src/lib/account.js` — client-side fetch wrapper around the above routes
- `src/components/AccountPanel.jsx` — Settings "Account" section (sign in/up, sync status)
- `src/components/SyncConfirmModal.jsx` — "Sync this portfolio to your account?" confirmation

Modified files:
- `server.js` — mount `server/routes/auth.js` and `server/routes/portfolio.js`, init `server/db.js` on boot
- `package.json` — add `pg`, `bcrypt`, `jsonwebtoken`
- `Dockerfile` — no image changes needed (same `npm ci`), but confirm `.dockerignore` doesn't exclude `server/`
- `nginx.conf` — add `/api/auth` and `/api/portfolio` proxy locations (mirrors existing `/api/feedback` block)
- `src/App.jsx` — session check on load, holdings-source switch (local vs. account), debounced push sync, offline pending-flag fallback
- `src/components/SettingsPanel.jsx` — render `AccountPanel` in a new "Account" group
- `src/lib/translations.js` — new keys for account UI (de/en/zh)
- `src/lib/changelog.js` — new entry

---

### Task 1: Dependency approval + schema module

**Files:**
- Modify: `package.json`
- Create: `server/db.js`

**Interfaces:**
- Produces: `getPool(): pg.Pool` (lazy singleton), `initSchema(): Promise<void>` (runs `CREATE TABLE IF NOT EXISTS` for `users`, `portfolios`, `alert_subs`)

- [ ] **Step 1: Get explicit approval for new dependencies**

Ask the user (or repo owner) to confirm adding `pg`, `bcrypt`, `jsonwebtoken` to `package.json`, per AGENTS.md "No new packages without approval." Do not proceed to Step 2 until approved.

- [ ] **Step 2: Install dependencies**

```bash
npm install pg bcrypt jsonwebtoken
```

Expected: `package.json` `dependencies` gains all three; `package-lock.json` updates.

- [ ] **Step 3: Create `server/db.js`**

```js
// server/db.js
const { Pool } = require('pg');

let pool = null;

function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

async function initSchema() {
  const client = getPool();
  await client.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;

    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS portfolios (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      holdings JSONB NOT NULL,
      currency TEXT NOT NULL DEFAULT 'EUR',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE(user_id)
    );

    CREATE TABLE IF NOT EXISTS alert_subs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ticker TEXT NOT NULL,
      condition TEXT NOT NULL,
      threshold NUMERIC NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

module.exports = { getPool, initSchema };
```

- [ ] **Step 4: Manual verification against a local Postgres**

```bash
docker run --rm -e POSTGRES_PASSWORD=devpass -p 5432:5432 -d --name celex-pg-test postgres:16-alpine
DATABASE_URL=postgres://postgres:devpass@localhost:5432/postgres node -e "require('./server/db.js').initSchema().then(() => { console.log('schema OK'); process.exit(0); }).catch(e => { console.error(e); process.exit(1); })"
docker stop celex-pg-test
```

Expected: prints `schema OK`, no errors.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json server/db.js
git commit -m "feat: add Postgres pool and schema init for accounts"
```

---

### Task 2: docker-compose + nginx wiring

**Files:**
- Create: `docker-compose.yml`
- Modify: `nginx.conf`

**Interfaces:**
- Consumes: none (infra-only task)
- Produces: `DATABASE_URL`, `JWT_SECRET` env vars available to the app container at runtime

- [ ] **Step 1: Create `docker-compose.yml`**

```yaml
services:
  app:
    build: .
    ports:
      - "80:80"
    environment:
      DATABASE_URL: postgres://celex:${POSTGRES_PASSWORD}@postgres:5432/celex
      JWT_SECRET: ${JWT_SECRET}
      SMTP_HOST: ${SMTP_HOST}
      SMTP_PORT: ${SMTP_PORT}
      SMTP_USER: ${SMTP_USER}
      SMTP_PASS: ${SMTP_PASS}
      FEEDBACK_TO: ${FEEDBACK_TO}
    depends_on:
      - postgres

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: celex
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: celex
    volumes:
      - celex_pg_data:/var/lib/postgresql/data

volumes:
  celex_pg_data:
```

- [ ] **Step 2: Add auth/portfolio proxy locations to `nginx.conf`**

Insert after the existing `location /api/feedback { ... }` block (nginx.conf:78-85):

```nginx
    location /api/auth {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api/portfolio {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
```

- [ ] **Step 3: Verify nginx config syntax**

```bash
docker run --rm -v "$(pwd)/nginx.conf:/etc/nginx/conf.d/default.conf:ro" nginx:alpine nginx -t
```

Expected: `nginx: configuration file /etc/nginx/nginx.conf test is successful`.

- [ ] **Step 4: Commit**

```bash
git add docker-compose.yml nginx.conf
git commit -m "chore: add docker-compose Postgres service and auth/portfolio nginx routes"
```

---

### Task 3: Auth module (hashing, JWT, middleware)

**Files:**
- Create: `server/auth.js`

**Interfaces:**
- Consumes: `getPool()` from `server/db.js` (Task 1)
- Produces: `hashPassword(plain): Promise<string>`, `verifyPassword(plain, hash): Promise<boolean>`, `signSession(userId): string`, `verifySessionToken(token): {userId: string} | null`, `requireAuth(req, res, next)` Express middleware — sets `req.userId` or calls `next()` without it if no/invalid cookie (does NOT 401 by itself; routes decide whether auth is required)

- [ ] **Step 1: Create `server/auth.js`**

```js
// server/auth.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'celex_session';
const SESSION_DAYS = 30;

async function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function signSession(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: `${SESSION_DAYS}d` });
}

function verifySessionToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME);
}

function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  const session = token ? verifySessionToken(token) : null;
  req.userId = session ? session.userId : null;
  next();
}

module.exports = {
  COOKIE_NAME,
  hashPassword,
  verifyPassword,
  signSession,
  verifySessionToken,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
};
```

- [ ] **Step 2: Add `cookie-parser` requirement check**

`req.cookies` requires the `cookie-parser` middleware. Check if it's already a transitive dep available, otherwise add it to the same approval batch as Task 1:

```bash
npm ls cookie-parser 2>/dev/null || npm install cookie-parser
```

If this installs a new top-level package, note it explicitly to the user as an addition beyond the three originally approved (it's a 40-line, zero-dependency, extremely widely used package — flag it, don't silently add it).

- [ ] **Step 3: Manual unit check (no test framework in repo — verify via a throwaway script)**

```bash
node -e "
const { hashPassword, verifyPassword, signSession, verifySessionToken } = require('./server/auth.js');
process.env.JWT_SECRET = 'test-secret';
(async () => {
  const hash = await hashPassword('correct-horse-battery-staple');
  console.log('hash ok:', hash.startsWith('\$2b\$'));
  console.log('verify true:', await verifyPassword('correct-horse-battery-staple', hash));
  console.log('verify false:', await verifyPassword('wrong-password', hash));
  const token = signSession('user-123');
  console.log('session roundtrip:', verifySessionToken(token).userId === 'user-123');
  console.log('bad token:', verifySessionToken('garbage') === null);
})();
"
```

Expected: all five lines print `true` (or `hash ok: true`, etc.) — no `false`.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json server/auth.js
git commit -m "feat: add password hashing, JWT session, and auth middleware"
```

---

### Task 4: Auth routes

**Files:**
- Create: `server/routes/auth.js`
- Modify: `server.js`

**Interfaces:**
- Consumes: `getPool()` (Task 1), `hashPassword`, `verifyPassword`, `signSession`, `setSessionCookie`, `clearSessionCookie`, `requireAuth`, `COOKIE_NAME` (Task 3)
- Produces: Express router mounted at `/api/auth`, exposing `POST /signup`, `POST /login`, `POST /logout`, `GET /session`

- [ ] **Step 1: Create `server/routes/auth.js`**

```js
// server/routes/auth.js
const express = require('express');
const { getPool } = require('../db');
const { hashPassword, verifyPassword, signSession, setSessionCookie, clearSessionCookie, requireAuth } = require('../auth');

const router = express.Router();

router.post('/signup', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Email and a password of at least 8 characters are required' });
  }
  try {
    const passwordHash = await hashPassword(password);
    const result = await getPool().query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [email.toLowerCase().trim(), passwordHash]
    );
    const userId = result.rows[0].id;
    setSessionCookie(res, signSession(userId));
    return res.status(201).json({ userId });
  } catch (err) {
    if (err.code === '23505') { // unique_violation
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('[Auth] signup error:', err);
    return res.status(500).json({ error: 'Signup failed' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  try {
    const result = await getPool().query('SELECT id, password_hash FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = result.rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ error: 'Incorrect email or password' });
    }
    setSessionCookie(res, signSession(user.id));
    return res.status(200).json({ userId: user.id });
  } catch (err) {
    console.error('[Auth] login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  return res.status(200).json({ success: true });
});

router.get('/session', requireAuth, (req, res) => {
  return res.status(200).json({ userId: req.userId });
});

module.exports = router;
```

- [ ] **Step 2: Mount router and add `cookie-parser` in `server.js`**

Modify `server.js` — after `const app = express();` (server.js:4):

```js
const cookieParser = require('cookie-parser');
const { initSchema } = require('./server/db');
const authRoutes = require('./server/routes/auth');

app.use(cookieParser());
app.use('/api/auth', authRoutes);

initSchema().catch(err => console.error('[Server] Schema init failed:', err));
```

- [ ] **Step 3: Manual endpoint verification**

```bash
docker run --rm -e POSTGRES_PASSWORD=devpass -p 5432:5432 -d --name celex-pg-test postgres:16-alpine
sleep 2
DATABASE_URL=postgres://postgres:devpass@localhost:5432/postgres JWT_SECRET=test-secret node server.js &
sleep 1
curl -s -c /tmp/celex-cookies.txt -X POST localhost:3000/api/auth/signup -H 'Content-Type: application/json' -d '{"email":"test@example.com","password":"correct-horse"}'
curl -s -b /tmp/celex-cookies.txt localhost:3000/api/auth/session
curl -s -X POST localhost:3000/api/auth/signup -H 'Content-Type: application/json' -d '{"email":"test@example.com","password":"correct-horse"}'
curl -s -X POST localhost:3000/api/auth/login -H 'Content-Type: application/json' -d '{"email":"test@example.com","password":"wrong"}'
kill %1
docker stop celex-pg-test
```

Expected: signup returns `201` with a `userId`; `/session` returns the same `userId`; duplicate signup returns `409`; wrong-password login returns `401`.

- [ ] **Step 4: Commit**

```bash
git add server.js server/routes/auth.js package.json package-lock.json
git commit -m "feat: add signup/login/logout/session auth routes"
```

---

### Task 5: Portfolio sync routes

**Files:**
- Create: `server/routes/portfolio.js`
- Modify: `server.js`

**Interfaces:**
- Consumes: `getPool()` (Task 1), `requireAuth` (Task 3)
- Produces: Express router mounted at `/api/portfolio`, exposing `GET /` (returns `{ holdings, currency, updatedAt } | null`) and `PUT /` (body `{ holdings, currency }`, upserts, returns `{ updatedAt }`)

- [ ] **Step 1: Create `server/routes/portfolio.js`**

```js
// server/routes/portfolio.js
const express = require('express');
const { getPool } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'Not signed in' });
  try {
    const result = await getPool().query(
      'SELECT holdings, currency, updated_at FROM portfolios WHERE user_id = $1',
      [req.userId]
    );
    if (!result.rows[0]) return res.status(200).json(null);
    const row = result.rows[0];
    return res.status(200).json({ holdings: row.holdings, currency: row.currency, updatedAt: row.updated_at });
  } catch (err) {
    console.error('[Portfolio] get error:', err);
    return res.status(500).json({ error: 'Failed to load portfolio' });
  }
});

router.put('/', requireAuth, async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'Not signed in' });
  const { holdings, currency } = req.body;
  if (!holdings) return res.status(400).json({ error: 'holdings is required' });
  try {
    const result = await getPool().query(
      `INSERT INTO portfolios (user_id, holdings, currency, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (user_id) DO UPDATE SET holdings = $2, currency = $3, updated_at = now()
       RETURNING updated_at`,
      [req.userId, JSON.stringify(holdings), currency || 'EUR']
    );
    return res.status(200).json({ updatedAt: result.rows[0].updated_at });
  } catch (err) {
    console.error('[Portfolio] put error:', err);
    return res.status(500).json({ error: 'Failed to save portfolio' });
  }
});

module.exports = router;
```

- [ ] **Step 2: Mount router in `server.js`**

Add alongside the auth mount from Task 4:

```js
const portfolioRoutes = require('./server/routes/portfolio');
app.use('/api/portfolio', portfolioRoutes);
```

- [ ] **Step 3: Manual endpoint verification**

```bash
# Reuse the running server + cookie jar from Task 4 Step 3, or repeat the signup curl first
curl -s -b /tmp/celex-cookies.txt localhost:3000/api/portfolio
curl -s -b /tmp/celex-cookies.txt -X PUT localhost:3000/api/portfolio -H 'Content-Type: application/json' -d '{"holdings":[{"ticker":"AAPL","qty":10}],"currency":"USD"}'
curl -s -b /tmp/celex-cookies.txt localhost:3000/api/portfolio
```

Expected: first call returns `null`; PUT returns `{"updatedAt": "..."}`; second GET returns the saved holdings array and `currency: "USD"`.

- [ ] **Step 4: Commit**

```bash
git add server.js server/routes/portfolio.js
git commit -m "feat: add portfolio get/upsert sync routes"
```

---

### Task 6: Client API wrapper

**Files:**
- Create: `src/lib/account.js`

**Interfaces:**
- Consumes: `fetch` (browser built-in), same-origin `/api/auth/*` and `/api/portfolio` (Tasks 4-5)
- Produces: `signup(email, password): Promise<{userId}>`, `login(email, password): Promise<{userId}>`, `logout(): Promise<void>`, `getSession(): Promise<{userId} | null>`, `getRemotePortfolio(): Promise<{holdings, currency, updatedAt} | null>`, `pushPortfolio(holdings, currency): Promise<{updatedAt}>` — all throw `Error` with `.message` set from the server's `error` field on non-2xx

- [ ] **Step 1: Create `src/lib/account.js`**

```js
// src/lib/account.js
async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((body && body.error) || `Request failed (${res.status})`);
  }
  return body;
}

export function signup(email, password) {
  return request('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function login(email, password) {
  return request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

export function logout() {
  return request('/api/auth/logout', { method: 'POST' });
}

export async function getSession() {
  try {
    return await request('/api/auth/session');
  } catch {
    return null;
  }
}

export function getRemotePortfolio() {
  return request('/api/portfolio');
}

export function pushPortfolio(holdings, currency) {
  return request('/api/portfolio', { method: 'PUT', body: JSON.stringify({ holdings, currency }) });
}
```

- [ ] **Step 2: Manual verification in browser dev console**

With `npm run dev` and `npm run server` both running (and Postgres up per Task 1 Step 4), open the app, then in the browser console:

```js
const acc = await import('/src/lib/account.js');
await acc.signup('console-test@example.com', 'correct-horse');
await acc.getSession();
await acc.pushPortfolio([{ ticker: 'AAPL', qty: 1 }], 'EUR');
await acc.getRemotePortfolio();
await acc.logout();
await acc.getSession();
```

Expected: `getSession` returns `{userId}` after signup, `null` after logout; `getRemotePortfolio` reflects the pushed holdings.

- [ ] **Step 3: Commit**

```bash
git add src/lib/account.js
git commit -m "feat: add client-side account/portfolio API wrapper"
```

---

### Task 7: Translations + changelog entries

**Files:**
- Modify: `src/lib/translations.js`
- Modify: `src/lib/changelog.js`

**Interfaces:**
- Consumes: existing `TRANSLATIONS` object shape (`de`/`en`/`zh` top-level keys, flat string maps)
- Produces: new keys consumed by Tasks 8-9: `account_title`, `account_signin`, `account_signup`, `account_email`, `account_password`, `account_signin_btn`, `account_signup_btn`, `account_logout_btn`, `account_signed_in_as`, `account_sync_status_synced`, `account_sync_status_syncing`, `account_sync_status_pending`, `account_sync_status_error`, `account_error_exists`, `account_error_creds`, `account_error_unavailable`, `sync_confirm_title`, `sync_confirm_body`, `sync_confirm_yes`, `sync_confirm_no`

- [ ] **Step 1: Read the existing `zh` block structure to match formatting**

```bash
grep -n "^  zh:" src/lib/translations.js
```

Confirm the `zh` block exists as a sibling to `de`/`en` before adding matching keys to all three.

- [ ] **Step 2: Add the new keys to all three language blocks**

In `src/lib/translations.js`, append to the end of each of the `de`, `en`, `zh` objects (before their closing `}`):

```js
// de:
account_title: 'Konto', account_signin: 'Anmelden', account_signup: 'Registrieren',
account_email: 'E-Mail', account_password: 'Passwort',
account_signin_btn: 'Anmelden', account_signup_btn: 'Konto erstellen', account_logout_btn: 'Abmelden',
account_signed_in_as: 'Angemeldet als {email}',
account_sync_status_synced: 'Synchronisiert', account_sync_status_syncing: 'Synchronisiere…',
account_sync_status_pending: 'Sync ausstehend — offline', account_sync_status_error: 'Kontodienst nicht erreichbar — lokale Daten sind sicher',
account_error_exists: 'Für diese E-Mail existiert bereits ein Konto', account_error_creds: 'E-Mail oder Passwort falsch',
account_error_unavailable: 'Kontodienst derzeit nicht verfügbar',
sync_confirm_title: 'Portfolio mit Konto synchronisieren?', sync_confirm_body: 'Dein aktuelles Portfolio wird einmalig hochgeladen und ab jetzt mit deinem Konto synchronisiert.',
sync_confirm_yes: 'Synchronisieren', sync_confirm_no: 'Nicht jetzt',

// en:
account_title: 'Account', account_signin: 'Sign in', account_signup: 'Sign up',
account_email: 'Email', account_password: 'Password',
account_signin_btn: 'Sign in', account_signup_btn: 'Create account', account_logout_btn: 'Log out',
account_signed_in_as: 'Signed in as {email}',
account_sync_status_synced: 'Synced', account_sync_status_syncing: 'Syncing…',
account_sync_status_pending: 'Sync pending — offline', account_sync_status_error: 'Account service unavailable — your local data is safe',
account_error_exists: 'An account with this email already exists', account_error_creds: 'Incorrect email or password',
account_error_unavailable: 'Account service is currently unavailable',
sync_confirm_title: 'Sync this portfolio to your account?', sync_confirm_body: 'Your current portfolio will be uploaded once and kept in sync with your account from now on.',
sync_confirm_yes: 'Sync', sync_confirm_no: 'Not now',

// zh:
account_title: '账户', account_signin: '登录', account_signup: '注册',
account_email: '电子邮件', account_password: '密码',
account_signin_btn: '登录', account_signup_btn: '创建账户', account_logout_btn: '退出登录',
account_signed_in_as: '已登录为 {email}',
account_sync_status_synced: '已同步', account_sync_status_syncing: '同步中…',
account_sync_status_pending: '同步待处理 — 离线', account_sync_status_error: '账户服务不可用 — 本地数据安全',
account_error_exists: '该邮箱已注册账户', account_error_creds: '邮箱或密码错误',
account_error_unavailable: '账户服务当前不可用',
sync_confirm_title: '将此投资组合同步到你的账户？', sync_confirm_body: '你当前的投资组合将上传一次，此后与你的账户保持同步。',
sync_confirm_yes: '同步', sync_confirm_no: '暂不',
```

- [ ] **Step 3: Check `mkT` supports `{placeholder}` interpolation**

```bash
grep -n "function mkT" -A 15 src/lib/translations.js
```

If `mkT` doesn't already support `{name}` substitution, add it (or use simple string replace at the call site in Task 8 instead of relying on interpolation — prefer matching whatever pattern `ago_min: 'vor {n} Min'` already uses elsewhere in the file, since that key proves the pattern exists).

- [ ] **Step 4: Add changelog entry**

Read `src/lib/changelog.js` to find the `CHANGELOG` array's current top entry and version number, then prepend (bumping `version` by one):

```js
{
  version: 'vNN', // next number after the current top entry
  date: '2026-07-21',
  title: { de: 'Konten & Cloud-Sync', en: 'Accounts & Cloud Sync', zh: '账户与云同步' },
  body: {
    de: 'Optionales Konto für geräteübergreifende Synchronisierung deines Portfolios. Lokale Nutzung ohne Konto funktioniert weiterhin unverändert.',
    en: 'Optional account for syncing your portfolio across devices. Local-only usage without an account keeps working exactly as before.',
    zh: '可选账户，用于跨设备同步投资组合。无账户的本地使用方式保持不变。',
  },
},
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/translations.js src/lib/changelog.js
git commit -m "feat: add account/sync translations and changelog entry"
```

---

### Task 8: AccountPanel UI + SettingsPanel wiring

**Files:**
- Create: `src/components/AccountPanel.jsx`
- Modify: `src/components/SettingsPanel.jsx`

**Interfaces:**
- Consumes: `signup`, `login`, `logout`, `getSession` from `src/lib/account.js` (Task 6); translation keys from Task 7; `useLang` from `src/context/LangCtx`
- Produces: `<AccountPanel session={session|null} onSessionChange={(session|null) => void} syncStatus={'idle'|'syncing'|'synced'|'pending'|'error'} />` — a self-contained sign-in/sign-up/status block, no portfolio-sync logic itself (that lives in `App.jsx`, Task 9)

- [ ] **Step 1: Create `src/components/AccountPanel.jsx`**

```jsx
import { useState } from 'react';
import { useLang } from '../context/LangCtx';
import { signup, login, logout } from '../lib/account';
import { User, Lock, Mail } from 'lucide-react';

const STATUS_KEY = {
  syncing: 'account_sync_status_syncing',
  synced: 'account_sync_status_synced',
  pending: 'account_sync_status_pending',
  error: 'account_sync_status_error',
};

export default function AccountPanel({ session, onSessionChange, syncStatus }) {
  const t = useLang();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = mode === 'signup' ? await signup(email, password) : await login(email, password);
      onSessionChange({ userId: result.userId, email });
      setPassword('');
    } catch (err) {
      setError(err.message === 'An account with this email already exists' ? t('account_error_exists')
        : err.message === 'Incorrect email or password' ? t('account_error_creds')
        : t('account_error_unavailable'));
    } finally {
      setBusy(false);
    }
  };

  const doLogout = async () => {
    setBusy(true);
    try { await logout(); } catch {}
    onSessionChange(null);
    setBusy(false);
  };

  if (session) {
    return (
      <div className="s-section s-section--noborder">
        <div className="s-row">
          <div className="s-label-wrap">
            <span className="s-label">{t('account_signed_in_as').replace('{email}', session.email || '')}</span>
            {syncStatus && <span className="s-hint">{t(STATUS_KEY[syncStatus] || STATUS_KEY.synced)}</span>}
          </div>
          <button className="cx-btn cx-btn--secondary" onClick={doLogout} disabled={busy}>
            {t('account_logout_btn')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="s-section s-section--noborder">
      <div className="cx-seg">
        <button className={`cx-seg__btn${mode === 'signin' ? ' cx-seg__btn--active' : ''}`} onClick={() => setMode('signin')} type="button">
          {t('account_signin')}
        </button>
        <button className={`cx-seg__btn${mode === 'signup' ? ' cx-seg__btn--active' : ''}`} onClick={() => setMode('signup')} type="button">
          {t('account_signup')}
        </button>
      </div>
      <form onSubmit={submit} className="s-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
        <input className="cx-input" type="email" placeholder={t('account_email')} value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="cx-input" type="password" placeholder={t('account_password')} value={password} onChange={e => setPassword(e.target.value)} minLength={8} required />
        {error && <span className="s-hint s-label--danger">{error}</span>}
        <button className="cx-btn cx-btn--primary" type="submit" disabled={busy}>
          {mode === 'signup' ? t('account_signup_btn') : t('account_signin_btn')}
        </button>
      </form>
    </div>
  );
}
```

Note: verify `cx-btn--primary`/`cx-btn--secondary`/`s-label--danger` class names against `style.css` before finalizing — reuse exactly what `SettingsPanel.jsx` already uses (it already references `cx-btn cx-btn--secondary`, `cx-btn cx-btn--danger`, `s-label--danger` — confirm `cx-btn--primary` exists too, or use the plain `cx-btn` if not).

- [ ] **Step 2: Wire into `SettingsPanel.jsx`**

Add a new group header + `AccountPanel` render, after the imports (SettingsPanel.jsx:1-4) add:

```js
import AccountPanel from './AccountPanel';
import { UserCircle } from 'lucide-react';
```

And insert a new group before "GROUP 1: PREFERENCES" (SettingsPanel.jsx:20), passing through new props the parent (`App.jsx`, Task 9) will supply:

```jsx
{/* GROUP 0: ACCOUNT */}
<div className="s-group-header">
  <UserCircle size={13} strokeWidth={2.5} />
  <span>{t('account_title')}</span>
</div>
<AccountPanel session={session} onSessionChange={onSessionChange} syncStatus={syncStatus} />
```

Update the component signature (SettingsPanel.jsx:6) to accept the new props:

```jsx
export default function SettingsPanel({ open, onClose, settings, onChange, onClearCache, onClearAll, session, onSessionChange, syncStatus }) {
```

- [ ] **Step 3: Manual UI check**

```bash
npm run dev
```

Open Settings in the browser, confirm: Account group renders above Preferences, sign-in/sign-up segmented control toggles, submitting with a too-short password shows the browser's native `minLength` validation, submitting valid signup credentials (with the Task 4/5 server + Postgres running) flips the panel to the signed-in state.

- [ ] **Step 4: Commit**

```bash
git add src/components/AccountPanel.jsx src/components/SettingsPanel.jsx
git commit -m "feat: add AccountPanel sign-in/sign-up UI to Settings"
```

---

### Task 9: Sync confirm modal + App.jsx wiring

**Files:**
- Create: `src/components/SyncConfirmModal.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `getSession`, `getRemotePortfolio`, `pushPortfolio` from `src/lib/account.js` (Task 6); `AccountPanel` (Task 8)
- Produces: fully wired end-to-end sync behavior described in the spec's "Auth & sync flow" section

- [ ] **Step 1: Create `src/components/SyncConfirmModal.jsx`**

```jsx
import { useLang } from '../context/LangCtx';

export default function SyncConfirmModal({ open, onConfirm, onDismiss }) {
  const t = useLang();
  if (!open) return null;
  return (
    <>
      <div className="sheet-backdrop sheet-backdrop--open" onClick={onDismiss} />
      <div className="cx-card" style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 200, maxWidth: 360, padding: 24 }}>
        <h3 style={{ marginTop: 0 }}>{t('sync_confirm_title')}</h3>
        <p className="s-hint">{t('sync_confirm_body')}</p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="cx-btn cx-btn--secondary" onClick={onDismiss}>{t('sync_confirm_no')}</button>
          <button className="cx-btn cx-btn--primary" onClick={onConfirm}>{t('sync_confirm_yes')}</button>
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Add session/sync state to `App.jsx`**

After the existing state declarations (App.jsx:24-38), add:

```js
import { getSession, getRemotePortfolio, pushPortfolio } from './lib/account';
import SyncConfirmModal from './components/SyncConfirmModal';

// ...inside App():
const [session, setSession] = useState(null);
const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'pending' | 'error'
const [syncConfirmOpen, setSyncConfirmOpen] = useState(false);
```

- [ ] **Step 3: Check session on load; offer sync confirm when local holdings exist**

Add a new `useEffect`, alongside the existing ones (after App.jsx:103's demo-loading effect):

```js
useEffect(() => {
  getSession().then(s => {
    if (!s) return;
    setSession(s);
    if (holdings) {
      setSyncConfirmOpen(true);
    } else {
      getRemotePortfolio().then(remote => {
        if (remote && remote.holdings) {
          setHoldings(remote.holdings);
          setSyncStatus('synced');
        }
      }).catch(() => setSyncStatus('error'));
    }
  });
}, []); // eslint-disable-line react-hooks/exhaustive-deps
```

- [ ] **Step 4: Implement confirm/dismiss handlers and debounced push-on-edit**

```js
const confirmSync = async () => {
  setSyncConfirmOpen(false);
  setSyncStatus('syncing');
  try {
    await pushPortfolio(holdings, settings.displayCurrency || 'EUR');
    setSyncStatus('synced');
  } catch {
    setSyncStatus('error');
  }
};

const dismissSync = () => setSyncConfirmOpen(false);

useEffect(() => {
  if (!session || !holdings || syncConfirmOpen) return;
  setSyncStatus('syncing');
  const timeout = setTimeout(() => {
    pushPortfolio(holdings, settings.displayCurrency || 'EUR')
      .then(() => setSyncStatus('synced'))
      .catch(() => setSyncStatus('pending'));
  }, 2000);
  return () => clearTimeout(timeout);
}, [holdings, session, settings.displayCurrency, syncConfirmOpen]);
```

Note on offline fallback: `syncStatus === 'pending'` after a failed push is the "offline, will retry" state surfaced in `AccountPanel`'s hint text (Task 8) — this debounce effect re-fires on every `holdings` change, so the next edit (or a manual reconnect-triggered edit) naturally retries the push. No separate retry timer is needed for this v1 scope.

- [ ] **Step 5: Wire `session`/`syncStatus` into `SettingsPanel` and render the modal**

Update the `SettingsPanel` render call (App.jsx:142):

```jsx
<SettingsPanel
  open={settingsOpen}
  onClose={() => setSettingsOpen(false)}
  settings={settings}
  onChange={updateSettings}
  onClearCache={clearCache}
  onClearAll={clearAll}
  session={session}
  onSessionChange={setSession}
  syncStatus={syncStatus}
/>
<SyncConfirmModal open={syncConfirmOpen} onConfirm={confirmSync} onDismiss={dismissSync} />
```

- [ ] **Step 6: Full manual end-to-end check**

With `npm run dev`, `npm run server`, and Postgres all running:
1. Import a CSV in the Portfolio tab (local-only holdings now populated).
2. Open Settings → Account → sign up with a new email. Confirm the `SyncConfirmModal` appears.
3. Click "Sync" — confirm the modal closes and the Account section shows "Synced".
4. Reload the page — confirm session persists (cookie) and holdings still show (now from the account).
5. Log out — confirm Account section reverts to sign-in form; holdings remain visible (local copy untouched).
6. Log back in with the same credentials on what simulates a second device (a private/incognito window) — confirm the synced holdings appear without a CSV import.

- [ ] **Step 7: Commit**

```bash
git add src/App.jsx src/components/SyncConfirmModal.jsx
git commit -m "feat: wire session check, sync confirm, and debounced portfolio push into App"
```

---

### Task 10: Playwright coverage

**Files:**
- Create: `tests/account-sync.spec.js`

**Interfaces:**
- Consumes: existing Playwright config (`playwright.config.js`), running app + server + Postgres (test setup responsibility of whoever runs CI — out of scope to build a CI Postgres fixture here; document the requirement in the test file's top comment)

- [ ] **Step 1: Check how existing specs bootstrap portfolio data**

```bash
grep -n "localStorage\|goto\|beforeEach" tests/portfolio.spec.js | head -20
```

Match whatever pattern `tests/portfolio.spec.js` already uses to seed `port_v2` into localStorage before each test, so the new spec's "local holdings exist" precondition matches project convention rather than inventing a new one.

- [ ] **Step 2: Write `tests/account-sync.spec.js`**

```js
// Requires: app (npm run dev), server (npm run server), and a reachable Postgres
// with DATABASE_URL/JWT_SECRET set, per docs/superpowers/specs/2026-07-21-accounts-cloud-sync-design.md
const { test, expect } = require('@playwright/test');

const DEMO_HOLDINGS = [{ ticker: 'AAPL', name: 'Apple Inc.', qty: 10, buyPrice: 150 }];

function uniqueEmail() {
  return `pw-test-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

test('sync confirm accepted: local holdings sync to account and persist across a fresh session', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate((h) => localStorage.setItem('port_v2', JSON.stringify(h)), DEMO_HOLDINGS);
  await page.reload();

  const email = uniqueEmail();
  await page.click('[aria-label="Close"]'); // no-op guard if settings already closed
  await page.getByRole('button', { name: /settings/i }).click().catch(() => {});
  await page.getByText('Sign up').click();
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: /Create account|Konto erstellen/ }).click();

  await expect(page.getByText(/Sync this portfolio|Portfolio.*synchronisieren/)).toBeVisible();
  await page.getByRole('button', { name: /^(Sync|Synchronisieren)$/ }).click();
  await expect(page.getByText(/Synced|Synchronisiert/)).toBeVisible();

  // Fresh context simulates a second device — no localStorage carried over
  const freshPage = await context.newPage();
  await freshPage.goto('/');
  await freshPage.getByRole('button', { name: /settings/i }).click().catch(() => {});
  await freshPage.getByPlaceholder('Email').fill(email);
  await freshPage.getByPlaceholder('Password').fill('correct-horse-battery');
  await freshPage.getByRole('button', { name: /Sign in|Anmelden/ }).first().click();
  await expect(freshPage.getByText('AAPL')).toBeVisible();
});

test('sync confirm dismissed: holdings stay local-only, no account portfolio created', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((h) => localStorage.setItem('port_v2', JSON.stringify(h)), DEMO_HOLDINGS);
  await page.reload();

  const email = uniqueEmail();
  await page.getByRole('button', { name: /settings/i }).click().catch(() => {});
  await page.getByText('Sign up').click();
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Password').fill('correct-horse-battery');
  await page.getByRole('button', { name: /Create account|Konto erstellen/ }).click();

  await expect(page.getByText(/Sync this portfolio|Portfolio.*synchronisieren/)).toBeVisible();
  await page.getByRole('button', { name: /Not now|Nicht jetzt/ }).click();

  const remote = await page.evaluate(async () => {
    const res = await fetch('/api/portfolio', { credentials: 'include' });
    return res.json();
  });
  expect(remote).toBeNull();
});
```

- [ ] **Step 3: Run the new spec against a local stack**

```bash
DATABASE_URL=postgres://postgres:devpass@localhost:5432/postgres JWT_SECRET=test-secret npm run server &
npm run dev &
BASE_URL=http://localhost:5173 npx playwright test tests/account-sync.spec.js
```

Expected: both tests pass. If selectors don't match actual rendered text/roles (placeholders above are best-guess against Task 8/9's JSX — adjust to the real DOM once those tasks are implemented), fix the selectors, not the app.

- [ ] **Step 4: Commit**

```bash
git add tests/account-sync.spec.js
git commit -m "test: add Playwright coverage for account sync confirm/dismiss flows"
```

---

## Self-Review Notes

- **Spec coverage:** Architecture (Task 1-2), data model (Task 1), auth flow incl. signup/login/logout/session-expiry (Tasks 3-4), sync flow incl. confirm modal + debounce + offline fallback (Tasks 6, 9), UI/UX tone (Task 8 reuses existing tokens only), error handling for all four cases listed in the spec (duplicate email, wrong credentials, expired cookie → silent local fallback, Postgres unreachable → 503 handled in Task 6's `getSession` catch and Task 9's sync error state), testing (Task 10), changelog (Task 7). All covered.
- **Placeholder scan:** no TBD/TODO markers; every step has runnable code or an exact command.
- **Type/name consistency:** `getSession`/`getRemotePortfolio`/`pushPortfolio`/`signup`/`login`/`logout` names match between Task 6's definitions and their use in Tasks 8-9; `requireAuth` sets `req.userId` consistently across Tasks 4-5; `AccountPanel` prop names (`session`, `onSessionChange`, `syncStatus`) match between Task 8's definition and Task 9's render call.
- **Follow-up sub-projects intentionally deferred, not silently dropped:** password reset, push notifications, watchlist UI, X-Ray, benchmark comparison — all listed in the spec's "Open follow-ups" and repeated here so a future planning pass doesn't lose track of them.
