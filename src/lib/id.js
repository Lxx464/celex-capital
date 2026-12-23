/**
 * Random ID for a new record. Not crypto.randomUUID(): browsers only offer it
 * over HTTPS and on localhost, so it is missing when a self-hosted Celex is
 * opened over plain http in the home network. getRandomValues works on both.
 */
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
