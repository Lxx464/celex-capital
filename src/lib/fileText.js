/**
 * Text of an imported file. Broker exports come as UTF-8, but Excel and older
 * bank software still write Windows-1252 ("Stück", "Münchener Rück") or
 * UTF-16. Reading those as UTF-8 breaks every umlaut and with it the column
 * names. Strict UTF-8 fails on such files, so it can decide.
 */
export function decodeText(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}

export const readTextFile = async file => decodeText(await file.arrayBuffer());
