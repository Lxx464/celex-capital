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

// ── Debug IDs (source map matching) ─────────────────────────────────────────
const DEBUG_ID = '3f2a9c1e-7b4d-4e8a-9c5f-1a2b3c4d5e6f';
const secret = 'private-example@example.test';

function eventWith(frames, debugMeta) {
  return {
    event_id: 'test-id',
    release: 'test-release',
    environment: 'test',
    exception: { values: [{ type: 'TypeError', value: secret, stacktrace: { frames } }] },
    ...(debugMeta === undefined ? {} : { debug_meta: debugMeta }),
  };
}
const appFrame = (file = 'app-test.js') => ({ filename: `https://example.test/assets/${file}`, lineno: 5, colno: 7 });
const image = (file = 'app-test.js', extra = {}) => ({
  type: 'sourcemap', code_file: `https://example.test/assets/${file}`, debug_id: DEBUG_ID, ...extra,
});

test('forwards the debug image of a kept frame with the same code_file as its filename', () => {
  const filtered = filterSentryEvent(eventWith([appFrame()], { images: [image()] }));
  assert.deepEqual(filtered.debug_meta, {
    images: [{ type: 'sourcemap', code_file: 'app:///assets/app-test.js', debug_id: DEBUG_ID }],
  });
  assert.equal(filtered.debug_meta.images[0].code_file, filtered.exception.values[0].stacktrace.frames[0].filename);
});

test('matches frames and images through the same normalisation, also with query strings and hashes', () => {
  const filtered = filterSentryEvent(eventWith(
    [{ filename: 'https://example.test/assets/app-test.js?v=2#top', lineno: 1, colno: 1 }, appFrame('chunk-b.js')],
    { images: [image(), image('chunk-b.js', { debug_id: DEBUG_ID.toUpperCase() })] },
  ));
  const files = filtered.exception.values[0].stacktrace.frames.map(frame => frame.filename);
  assert.deepEqual(files, ['app:///assets/app-test.js', 'app:///assets/chunk-b.js']);
  assert.deepEqual(filtered.debug_meta.images.map(img => img.code_file), files);
  assert.equal(filtered.debug_meta.images[1].debug_id, DEBUG_ID, 'IDs are normalised to lower case');
});

test('forwards each file once and only files that have a kept frame', () => {
  const filtered = filterSentryEvent(eventWith([appFrame()], { images: [
    image(), image(), image('not-in-stack.js'),
    { type: 'sourcemap', code_file: `https://example.test/${secret}/third-party.js`, debug_id: DEBUG_ID },
  ] }));
  assert.deepEqual(filtered.debug_meta.images.map(img => img.code_file), ['app:///assets/app-test.js']);
  assert(!JSON.stringify(filtered).includes(secret));
});

test('sends only type, code_file and debug_id of an image, nothing else', () => {
  const filtered = filterSentryEvent(eventWith([appFrame()], {
    images: [image('app-test.js', { debug_file: secret, arch: secret, image_addr: secret, extra: { secret } })],
    other: secret,
  }));
  assert.deepEqual(Object.keys(filtered.debug_meta), ['images']);
  assert.deepEqual(Object.keys(filtered.debug_meta.images[0]).sort(), ['code_file', 'debug_id', 'type']);
  assert(!JSON.stringify(filtered).includes(secret));
});

test('sends no debug_meta when it is missing or empty', () => {
  for (const debugMeta of [undefined, null, {}, { images: [] }]) {
    const filtered = filterSentryEvent(eventWith([appFrame()], debugMeta));
    assert(filtered, 'the error itself is still reported');
    assert(!('debug_meta' in filtered), `debug_meta ${JSON.stringify(debugMeta)}`);
  }
});

test('ignores malformed debug metadata without losing the error', () => {
  const malformed = [
    'text', 42, [], { images: 'text' }, { images: { type: 'sourcemap' } },
    { images: [null, undefined, 7, 'x', [], {}] },
    { images: [image('app-test.js', { type: 'macho' })] },
    { images: [image('app-test.js', { type: undefined })] },
    { images: [image('app-test.js', { debug_id: undefined })] },
    { images: [image('app-test.js', { debug_id: 12345 })] },
    { images: [image('app-test.js', { debug_id: '' })] },
    { images: [image('app-test.js', { debug_id: 'not-a-uuid' })] },
    { images: [image('app-test.js', { debug_id: `${DEBUG_ID}-${secret}` })] },
    { images: [image('app-test.js', { debug_id: secret })] },
    { images: [image('app-test.js', { code_file: undefined })] },
    { images: [image('app-test.js', { code_file: { toString: () => 'x' } })] },
    { images: [image('app-test.js', { code_file: `https://example.test/${secret}.js` })] },
  ];
  for (const debugMeta of malformed) {
    const filtered = filterSentryEvent(eventWith([appFrame()], debugMeta));
    assert(filtered, `error kept for ${JSON.stringify(debugMeta)}`);
    assert(!('debug_meta' in filtered), `no debug_meta for ${JSON.stringify(debugMeta)}`);
    assert.equal(filtered.exception.values[0].stacktrace.frames.length, 1);
    assert(!JSON.stringify(filtered).includes(secret));
  }
});

test('survives odd frames and exceptions', () => {
  const filtered = filterSentryEvent({ exception: { values: [
    null,
    { stacktrace: null },
    { type: 'TypeError', stacktrace: { frames: [
      null, {}, { filename: 42 }, { filename: { toString: () => '/assets/x.js' } },
      { filename: 'https://example.test/assets/app-test.js', lineno: '17', colno: { secret } },
    ] } },
  ] } });
  assert.deepEqual(filtered.exception.values[0].stacktrace.frames, [{ filename: 'app:///assets/app-test.js', in_app: true }]);
  assert(!JSON.stringify(filtered).includes('secret'));
});

test('transmits only the allow-listed event fields', () => {
  const filtered = filterSentryEvent({
    ...eventWith([appFrame()], { images: [image()] }),
    sdk: { name: 'x' }, contexts: { os: { name: 'x' } }, tags: { a: secret }, extra: { a: secret },
    request: { url: secret }, user: { email: secret }, breadcrumbs: [{ message: secret }],
    server_name: secret, transaction: secret, message: secret, modules: { [secret]: '1' },
  });
  assert.deepEqual(Object.keys(filtered).sort(),
    ['debug_meta', 'environment', 'event_id', 'exception', 'level', 'platform', 'release', 'timestamp']);
  assert.deepEqual(Object.keys(filtered.exception.values[0]).sort(), ['stacktrace', 'type', 'value']);
  assert.deepEqual(Object.keys(filtered.exception.values[0].stacktrace.frames[0]).sort(), ['colno', 'filename', 'in_app', 'lineno']);
  assert(!JSON.stringify(filtered).includes(secret));
});

// ── Backend: dependency frames ──────────────────────────────────────────────
test('keeps errors thrown inside a dependency, with the path reduced to the package location', () => {
  const filtered = filterSentryEvent({
    release: 'test-release',
    exception: { values: [{ type: 'SyntaxError', value: secret, stacktrace: { frames: [
      { filename: `/home/${secret}/app/node_modules/express/lib/router/index.js`, lineno: 10, colno: 2 },
      { filename: 'file:///app/node_modules/@scope/pkg/dist/index.mjs', lineno: 1, colno: 1 },
      { filename: 'node:internal/process/task_queues', lineno: 95, colno: 5 },
      { filename: `/home/${secret}/app/server/index.js`, lineno: 20, colno: 9 },
    ] } }] },
  });
  assert.deepEqual(filtered.exception.values[0].stacktrace.frames, [
    { filename: 'app:///node_modules/express/lib/router/index.js', lineno: 10, colno: 2, in_app: false },
    { filename: 'app:///node_modules/@scope/pkg/dist/index.mjs', lineno: 1, colno: 1, in_app: false },
    { filename: 'app:///server/index.js', lineno: 20, colno: 9, in_app: true },
  ]);
  assert(!JSON.stringify(filtered).includes(secret));
  assert(!('debug_meta' in filtered));
});

test('still drops errors that only have Node internals or unknown files', () => {
  assert.equal(filterSentryEvent({ exception: { values: [{ stacktrace: { frames: [
    { filename: 'node:internal/process/task_queues' }, { filename: '/usr/lib/node/other.js' },
  ] } }] } }), null);
});

test('dependency frames never leak directory names above node_modules, also below a folder called src', () => {
  const frames = [
    '/Users/alice/src/client-acme-portfolio/node_modules/express/lib/router/index.js',
    '/home/bob/src/private-project/node_modules/.pnpm/pkg@1.0.0/node_modules/pkg/dist/index.cjs',
    'C:\\Users\\carol\\src\\secret\\node_modules\\express\\index.js',
    '/app/node_modules/outer/node_modules/inner/lib/x.js',
  ].map(filename => ({ filename, lineno: 1, colno: 1 }));
  const filtered = filterSentryEvent({ exception: { values: [{ type: 'Error', stacktrace: { frames } }] } });
  assert.deepEqual(filtered.exception.values[0].stacktrace.frames.map(frame => frame.filename), [
    'app:///node_modules/express/lib/router/index.js',
    'app:///node_modules/pkg/dist/index.cjs',
    'app:///node_modules/inner/lib/x.js',
  ]);
  const json = JSON.stringify(filtered);
  for (const leaked of ['alice', 'bob', 'carol', 'acme', 'private-project', 'secret', 'pnpm', 'node_modules/outer']) {
    assert(!json.includes(leaked), `${leaked} must not be sent`);
  }
});

test('the backend entry file never leaks directory names above it, also below a folder called src', () => {
  const filtered = filterSentryEvent({ exception: { values: [{ type: 'Error', stacktrace: { frames: [
    { filename: '/Users/alice/src/client-acme-portfolio/server/index.js', lineno: 3, colno: 4 },
  ] } }] } });
  assert.deepEqual(filtered.exception.values[0].stacktrace.frames, [
    { filename: 'app:///server/index.js', lineno: 3, colno: 4, in_app: true },
  ]);
  assert(!JSON.stringify(filtered).includes('alice') && !JSON.stringify(filtered).includes('acme'));
});
