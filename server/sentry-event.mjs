const exceptionTypes = new Set([
  'Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError',
  'URIError', 'AggregateError', 'AbortError',
]);

// Keep only stack locations. Exception text, URLs, headers, user data and
// breadcrumbs can contain portfolio values, feedback or credentials.
export function filterSentryEvent(event, hint) {
  if (hint) hint.attachments = [];
  const exceptions = (event.exception?.values ?? []).flatMap(exception => {
    const frames = (exception.stacktrace?.frames ?? []).flatMap(frame => {
      const path = (frame.filename ?? '').split(/[?#]/, 1)[0];
      const asset = path.match(/\/(assets\/[\w.-]+\.js|src\/[\w./-]+\.[jt]sx?|server\/index\.js)$/)?.[1];
      if (!asset) return [];
      return [{ filename: `app:///${asset}`, lineno: frame.lineno, colno: frame.colno, in_app: true }];
    });
    if (!frames.length) return [];
    return [{
      type: exceptionTypes.has(exception.type) ? exception.type : 'Error',
      value: 'Application exception',
      stacktrace: { frames },
    }];
  });
  if (!exceptions.length) return null;
  return {
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: 'javascript',
    level: 'error',
    environment: event.environment,
    release: event.release,
    exception: { values: exceptions },
  };
}
