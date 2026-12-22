import { isIBKRStatement, looksLikeTransactions, parseNumber, parsePortfolioCSV } from './csv';
import { holdingsFromBookings } from './bookings';
import { validProfiles } from './importProfiles';
import { guessTable, positionColumns, readablePositions, tableSignature, textLines } from './importTable';

/** The table a user could name the columns of, or null for prose and for statements with several tables. */
function mappableTable(text) {
  if (isIBKRStatement(textLines(text))) return null;
  const table = guessTable(text);
  if (!table || table.headers.length < 3) return null;
  // Lines of another length are titles and totals; at least one has to hold a number.
  const filled = table.rows.some(cells => cells.length > 2 && cells.some(c => /\d/.test(c) && parseNumber(c, 'de') !== 0));
  return filled ? { ...table, signature: tableSignature(table.headers) } : null;
}

const positions = (text, mapping) => {
  const info = {};
  const rows = parsePortfolioCSV(text, info, mapping);
  return { kind: 'positions', rows, numberFormat: info.numberFormat, currency: info.currency, stats: { lines: info.lines } };
};
const bookings = (text, mapping) => {
  const read = holdingsFromBookings(text, mapping);
  return read && { kind: 'bookings', ...read };
};
/** Anything to show: a position, or at least one that could not be worked out. */
const useful = read => !!read && (read.rows.length > 0 || (read.kind === 'bookings' && (read.bookings.issues.length > 0 || read.bookings.buys > 0)));

/** Reads the file with the columns of a profile. */
export function readWithProfile(text, table, profile) {
  const mapping = { at: table.at, delimiter: table.delimiter, columns: profile.columns, numberFormat: profile.numberFormat || undefined };
  return { ...(profile.kind === 'bookings' ? bookings : positions)(text, mapping), table, profile };
}

/**
 * One way in for every text file: a list of positions, a list of bookings, or
 * a table whose columns the user has to name (`profiles` holds what they named
 * before).
 *
 * { kind: 'positions' | 'bookings', rows, numberFormat, currency, table, … }
 * when there is something to review. Otherwise { kind: null, table, error }:
 * with `ask` the user can name the columns, without it `error` is the message.
 */
export function readImportFile(text, profiles) {
  const table = mappableTable(text);
  if (table && validProfiles(profiles) && Object.hasOwn(profiles, table.signature)) {
    const read = readWithProfile(text, table, profiles[table.signature]);
    if (useful(read)) return read;
  }
  if (looksLikeTransactions(text)) {
    const read = bookings(text);
    if (useful(read)) return { ...read, table };
    // An account statement without quantities. With five columns or more they can still be there under another name.
    return { kind: null, table: table && table.headers.length > 4 ? table : null, error: 'import_err_transactions' };
  }
  const read = positions(text);
  if (useful(read)) return { ...read, table };
  // Known columns without a position (an empty template) are no question about columns.
  return { kind: null, table, ask: !!table && !readablePositions(positionColumns(table.headers)), error: 'import_err_empty' };
}
