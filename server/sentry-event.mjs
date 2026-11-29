const exceptionTypes = new Set([
  'Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError',
  'URIError', 'AggregateError', 'AbortError',
]);

// Static code locations only. The capture group starts at the first recognised
// directory, so absolute prefixes (home directories, container paths, hosts)
// never leave the process.
const KNOWN_FILE = /\/(assets\/[\w.-]+\.js|src\/[\w./-]+\.[jt]sx?|server\/index\.js)$/;
// Dependency frames (backend): an error thrown inside a library has no
// application frame of its own. Only the path below the innermost node_modules
// is kept, so no directory above it (which may be a user or project name, e.g.
// ~/src/<project>/node_modules/...) can match one of the rules above.
const DEPENDENCY_FILE = /^((?:@[\w.-]+\/)?[\w.-]+\/[\w./-]+\.[cm]?js)$/;
const DEBUG_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One normalisation for stack frames and debug images. Sentry links a debug ID
// to a frame by comparing the image's code_file with the frame's file name, so
// both must come out as the same string.
function locate(filename) {
  if (typeof filename !== 'string') return null;
  const path = filename.split(/[?#]/, 1)[0];
  const marker = path.lastIndexOf('/node_modules/');
  if (marker !== -1) {
    const dependency = path.slice(marker + '/node_modules/'.length).match(DEPENDENCY_FILE)?.[1];
    return dependency ? `app:///node_modules/${dependency}` : null;
  }
  // The backend entry is matched exactly first: a parent folder called `src` must not win.
  if (path.endsWith('/server/index.js')) return 'app:///server/index.js';
  const known = path.match(KNOWN_FILE)?.[1];
  return known ? `app:///${known}` : null;
}

function cleanFrame(frame) {
  const filename = locate(frame?.filename);
  if (!filename) return null;
  const clean = { filename };
  if (Number.isInteger(frame.lineno)) clean.lineno = frame.lineno;
  if (Number.isInteger(frame.colno)) clean.colno = frame.colno;
  clean.in_app = !filename.startsWith('app:///node_modules/');
  return clean;
}

// Source map matching needs {type, code_file, debug_id} and nothing else. Only
// images for files that survive in the kept stack frames are forwarded; any
// other field of an image (debug_file, arch, addresses) is dropped.
function cleanDebugMeta(debugMeta, keptFiles) {
  const images = Array.isArray(debugMeta?.images) ? debugMeta.images : [];
  const byFile = new Map();
  for (const image of images) {
    if (image?.type !== 'sourcemap') continue;
    if (typeof image.debug_id !== 'string' || !DEBUG_ID.test(image.debug_id)) continue;
    const codeFile = locate(image.code_file);
    if (!codeFile || !keptFiles.has(codeFile) || byFile.has(codeFile)) continue;
    byFile.set(codeFile, { type: 'sourcemap', code_file: codeFile, debug_id: image.debug_id.toLowerCase() });
  }
  return byFile.size ? { images: [...byFile.values()] } : null;
}

// Keep only stack locations. Exception text, URLs, headers, user data and
// breadcrumbs can contain portfolio values, feedback or credentials.
export function filterSentryEvent(event, hint) {
  if (hint) hint.attachments = [];
  const keptFiles = new Set();
  const exceptions = (event.exception?.values ?? []).flatMap(exception => {
    const frames = (exception?.stacktrace?.frames ?? []).flatMap(frame => {
      const clean = cleanFrame(frame);
      if (!clean) return [];
      keptFiles.add(clean.filename);
      return [clean];
    });
    if (!frames.length) return [];
    return [{
      type: exceptionTypes.has(exception.type) ? exception.type : 'Error',
      value: 'Application exception',
      stacktrace: { frames },
    }];
  });
  if (!exceptions.length) return null;
  const debugMeta = cleanDebugMeta(event.debug_meta, keptFiles);
  return {
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: 'javascript',
    level: 'error',
    environment: event.environment,
    release: event.release,
    exception: { values: exceptions },
    ...(debugMeta && { debug_meta: debugMeta }),
  };
}
