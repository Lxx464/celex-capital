import test, { after } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import feedback from './feedback.cjs';

const env = { FEEDBACK_DIRECT_ENABLED: 'true', SMTP_HOST: 'smtp.resend.com',
  SMTP_USER: 'resend', SMTP_PASS: 'fake-test-only', SMTP_PORT: '465',
  SMTP_FROM_NAME: 'Celex Tracker', SMTP_FROM_ADDRESS: 'noreply@example.com',
  FEEDBACK_TO: 'support@example.com', FEEDBACK_DAILY_LIMIT: '3' };

const dirs = [];
function budgetDir() {
  const dir = mkdtempSync(join(tmpdir(), 'celex-feedback-'));
  dirs.push(dir);
  return dir;
}
after(() => { for (const dir of dirs) rmSync(dir, { recursive: true, force: true }); });

function fixture(override = {}, smtp = {}) {
  const calls = [];
  let errors = 0;
  let time = Date.UTC(2026, 11, 24);
  const handler = feedback.createFeedbackHandler({
    env: { ...env, FEEDBACK_BUDGET_DIR: budgetDir(), ...override }, now: () => time,
    createTransport: options => ({ sendMail: async message => {
      calls.push({ options, message });
      if (smtp.fail) throw new Error('test-only');
      return { accepted: ['support@example.com'], rejected: [], messageId: 'test-id', ...smtp.info };
    }}),
    onError: () => errors++,
  });
  async function send(body = { category: 'bug', message: 'Test' }, headers = {}, isJson = true) {
    const req = { body, headers, socket: { remoteAddress: '127.0.0.1' }, is: () => isJson };
    const res = { code: 0, status(n) { this.code = n; return this; }, json(data) { this.data = data; return this; } };
    await handler(req, res);
    return res;
  }
  return { send, calls, errors: () => errors, advance: ms => { time += ms; } };
}
test('direct sending is disabled by default, even with credentials', async () => {
  const f = fixture({ FEEDBACK_DIRECT_ENABLED: undefined });
  assert.equal((await f.send()).code, 503);
  assert.equal(f.calls.length, 0);
});
test('SMTP login is separate from From, uses TLS and fixed recipient', async () => {
  const f = fixture();
  const r = await f.send({ category: 'bug', message: 'Fictional feedback', email: 'user@example.com',
    to: 'attacker@example.com', rawBody: 'do not trust this', html: '<b>do not trust</b>',
    systemInfo: { language: 'de', holdings: 'do not send' } });
  assert.equal(r.code, 200);
  assert.deepEqual(r.data, { success: true });
  const { options, message } = f.calls[0];
  assert.equal(options.auth.user, 'resend');
  assert.equal(options.secure, true);
  assert.equal(options.tls.rejectUnauthorized, true);
  assert.equal(message.from.address, 'noreply@example.com');
  assert.equal(message.to, 'support@example.com');
  assert.equal(message.replyTo, 'user@example.com');
  assert.match(message.text, /Fictional feedback/);
  assert.match(message.text, /language: de/);
  assert.doesNotMatch(message.text, /do not/);
  assert.equal(message.html, undefined);
});
test('only explicitly supplied metadata and optional email are included', async () => {
  const f = fixture();
  await f.send();
  assert.equal(f.calls[0].message.replyTo, undefined);
  assert.doesNotMatch(f.calls[0].message.text, /System information/);
});
test('invalid inputs, MIME and cross-site browser requests never send', async () => {
  const f = fixture();
  assert.equal((await f.send({ category: 'other', message: '' })).code, 400);
  assert.equal((await f.send({ category: 'bug', message: 'x', email: 'one@example.com,two@example.com' })).code, 400);
  assert.equal((await f.send({ category: 'bug', message: 'x'.repeat(5001) })).code, 400);
  assert.equal((await f.send(undefined, {}, false)).code, 415);
  assert.equal((await f.send(undefined, { 'sec-fetch-site': 'cross-site' })).code, 403);
  assert.equal(f.calls.length, 0);
});
test('global daily attempt limit also applies to distinct client IPs and resets at UTC midnight', async () => {
  const f = fixture({ FEEDBACK_DAILY_LIMIT: '2' });
  assert.equal((await f.send(undefined, { 'x-real-ip': 'a' })).code, 200);
  assert.equal((await f.send(undefined, { 'x-real-ip': 'b' })).code, 200);
  assert.equal((await f.send(undefined, { 'x-real-ip': 'c' })).code, 429);
  f.advance(24 * 60 * 60 * 1000);
  assert.equal((await f.send(undefined, { 'x-real-ip': 'c' })).code, 200);
  assert.equal(f.calls.length, 3);
});
test('per-IP abuse limit stays in force', async () => {
  const f = fixture({ FEEDBACK_DAILY_LIMIT: '30' });
  for (let i = 0; i < 5; i++) assert.equal((await f.send()).code, 200);
  assert.equal((await f.send()).code, 429);
  f.advance(10 * 60 * 1000);
  assert.equal((await f.send()).code, 200);
});
test('SMTP error or rejected recipient is never reported as delivered', async () => {
  for (const smtp of [{ fail: true }, { info: { accepted: [], rejected: ['support@example.com'] } }]) {
    const f = fixture({}, smtp);
    const r = await f.send();
    assert.equal(r.code, 502);
    assert.equal(r.data.success, undefined);
    assert.equal(f.errors(), 1);
    assert.equal(f.calls.length, 1);
  }
});
test('malformed transport or recipient configuration fails closed', () => {
  const configured = { ...env, FEEDBACK_BUDGET_DIR: budgetDir() };
  assert.equal(feedback.config({ ...configured, FEEDBACK_TO: 'a@example.com,b@example.com' }), null);
  assert.equal(feedback.config({ ...configured, SMTP_FROM_ADDRESS: '', SMTP_USER: 'resend' }), null);
  assert.equal(feedback.config({ ...configured, SMTP_PORT: 'NaN' }), null);
  const cfg = feedback.config({ ...configured, SMTP_PORT: '587', SMTP_SECURE: 'false' });
  assert.equal(cfg.transport.requireTLS, true);
  assert.equal(cfg.transport.tls.rejectUnauthorized, true);
});

test('daily budget survives handler restart and clamps to 30 across distinct IPs', async () => {
  const dir = budgetDir();
  const a = fixture({ FEEDBACK_BUDGET_DIR: dir, FEEDBACK_DAILY_LIMIT: '999' });
  const b = fixture({ FEEDBACK_BUDGET_DIR: dir, FEEDBACK_DAILY_LIMIT: '999' });
  for (let i = 0; i < 30; i++) {
    assert.equal((await (i % 2 ? a : b).send(undefined, { 'x-real-ip': 'ip' + i })).code, 200);
  }
  const restarted = fixture({ FEEDBACK_BUDGET_DIR: dir });
  assert.equal((await restarted.send()).code, 429);
  assert.equal(restarted.calls.length, 0);
  restarted.advance(24 * 60 * 60 * 1000);
  assert.equal((await restarted.send()).code, 200);
});
test('unavailable persistent budget fails closed; failed SMTP consumes a slot', async () => {
  const broken = fixture({ FEEDBACK_BUDGET_DIR: join(budgetDir(), 'missing') });
  assert.equal((await broken.send()).code, 503);
  assert.equal(broken.calls.length, 0);
  const dir = budgetDir();
  const failing = fixture({ FEEDBACK_BUDGET_DIR: dir, FEEDBACK_DAILY_LIMIT: '1' }, { fail: true });
  assert.equal((await failing.send()).code, 502);
  const restarted = fixture({ FEEDBACK_BUDGET_DIR: dir, FEEDBACK_DAILY_LIMIT: '1' });
  assert.equal((await restarted.send()).code, 429);
  assert.equal(restarted.calls.length, 0);
});
test('read-only secret file is preferred; missing configured secret fails closed', () => {
  const dir = budgetDir();
  const secret = join(dir, 'smtp-key');
  writeFileSync(secret, 'fake-file-key\n', { mode: 0o600 });
  const cfg = feedback.config({ ...env, FEEDBACK_BUDGET_DIR: dir, SMTP_PASS_FILE: secret, SMTP_PASS: 'fake-fallback' });
  assert.equal(cfg.transport.auth.pass, 'fake-file-key');
  assert.equal(feedback.config({ ...env, FEEDBACK_BUDGET_DIR: dir, SMTP_PASS_FILE: secret + '.missing' }), null);
});
