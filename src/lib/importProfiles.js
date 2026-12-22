import { bookingColumns, BOOKING_FIELDS, positionColumns, POSITION_FIELDS, readableBookings, readablePositions } from './importTable';

/**
 * What the user said about the columns of a file, kept per set of column names
 * so that the next export is read without asking:
 * { "<signature>": { kind, columns: { field: index }, numberFormat } }.
 */
export const COLUMN_FIELDS = { positions: POSITION_FIELDS, bookings: BOOKING_FIELDS };
export const enoughColumns = (kind, columns) => (kind === 'bookings' ? readableBookings : readablePositions)(columns);
export const MAX_PROFILES = 30;

const validProfile = p => !!p && typeof p === 'object' && Object.hasOwn(COLUMN_FIELDS, p.kind) && ['', 'de', 'en'].includes(p.numberFormat)
  && !!p.columns && typeof p.columns === 'object' && !Array.isArray(p.columns)
  && Object.entries(p.columns).every(([field, i]) => COLUMN_FIELDS[p.kind].includes(field) && Number.isInteger(i) && i >= 0 && i < 500)
  && enoughColumns(p.kind, p.columns);
export const validProfiles = all => !!all && typeof all === 'object' && !Array.isArray(all) && Object.keys(all).length <= MAX_PROFILES
  && Object.entries(all).every(([key, p]) => /^\d{1,4}-[0-9a-f]{1,8}$/.test(key) && validProfile(p));

/** The profiles with this one added; the oldest makes room. */
export function rememberProfile(profiles, signature, profile) {
  const others = Object.entries(validProfiles(profiles) ? profiles : {}).filter(([key]) => key !== signature);
  return Object.fromEntries([...others.slice(1 - MAX_PROFILES), [signature, profile]]);
}

/** What Celex picks on its own, so that the user only fixes what is wrong. */
export function suggestProfile(headers, kind) {
  const guess = { positions: positionColumns(headers), bookings: bookingColumns(headers) };
  // One field for ISIN, WKN and ticker: a list of bookings rarely has more than one of them.
  if (guess.bookings.isin === undefined && guess.bookings.wkn !== undefined) guess.bookings.isin = guess.bookings.wkn;
  const chosen = kind || (guess.bookings.date !== undefined && !readablePositions(guess.positions) ? 'bookings' : 'positions');
  return { kind: chosen, numberFormat: '', columns: Object.fromEntries(Object.entries(guess[chosen]).filter(([field]) => COLUMN_FIELDS[chosen].includes(field))) };
}
