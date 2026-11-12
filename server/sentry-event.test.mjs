import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterSentryEvent } from './sentry-event.mjs';

test('keeps stack positions and discards personal data and unrecognised files', () => {
  const secret = 'private-example@example.test';
  const hint = { attachments: [{ data: secret }] };
  const filtered = filterSentryEvent({
    event_id: 'test-id',
    environment: 'test',
    release: 'test-release',
    request: { url: `https://example.test/?private=${secret}` },
    user: { email: secret },
    breadcrumbs: [{ message: secret }],
    exception: { values: [{
      type: 'TypeError',
      value: secret,
      stacktrace: { frames: [
        { filename: `https://example.test/assets/app-test.js?private=${secret}`, lineno: 17, colno: 3 },
        { filename: `https://example.test/${secret}`, lineno: 4 },
      ] },
    }] },
  }, hint);

  assert.equal(filtered.release, 'test-release');
  assert.equal(filtered.environment, 'test');
  assert.deepEqual(filtered.exception.values, [{
    type: 'TypeError',
    value: 'Application exception',
    stacktrace: { frames: [{ filename: 'app:///assets/app-test.js', lineno: 17, colno: 3, in_app: true }] },
  }]);
  assert(!JSON.stringify(filtered).includes(secret));
  assert.deepEqual(hint.attachments, []);
});

test('drops errors without a recognised application stack', () => {
  assert.equal(filterSentryEvent({ exception: { values: [{
    stacktrace: { frames: [{ filename: 'https://example.test/third-party.js' }] },
  }] } }), null);
});
