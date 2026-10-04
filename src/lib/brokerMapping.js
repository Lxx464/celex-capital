import { splitCSV } from './csv';
import { parseTransactions } from './analysis';

export const TX_FIELDS = ['id', 'date', 'type', 'isin', 'quantity', 'amount', 'fee', 'currency'];
export function readBrokerCSV(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).filter(line => line.trim());
  if (lines.length < 2 || lines.length > 5001) throw Error('transactions_format');
  const delimiter = [',', ';', '\t'].sort((a, b) => splitCSV(lines[0], b).length - splitCSV(lines[0], a).length)[0];
  const headers = splitCSV(lines.shift(), delimiter).map(s => s.trim());
  if (headers.length < 2 || new Set(headers).size !== headers.length || headers.some(h => !h || h.length > 100)) throw Error('transactions_format');
  const rows = lines.map(line => splitCSV(line, delimiter));
  if (rows.some(r => r.length !== headers.length)) throw Error('transactions_format');
  return { headers, rows, signature: JSON.stringify(headers) };
}
const aliases = {
  id: ['id', 'referenz', 'reference', 'transaktionsid', 'order id', 'buchungsnummer'], date: ['date', 'datum', 'buchungstag', 'buchungsdatum'], type: ['type', 'typ', 'art', 'transaktion', 'transaction type'], isin: ['isin'], quantity: ['quantity', 'stückzahl', 'anzahl', 'stücke', 'menge'], amount: ['amount', 'betrag', 'wert', 'volumen'], fee: ['fee', 'gebühr', 'gebühren', 'kosten'], currency: ['currency', 'währung', 'waehrung'],
};
const typeAliases = { buy: 'buy', kauf: 'buy', sell: 'sell', verkauf: 'sell', deposit: 'deposit', einzahlung: 'deposit', withdrawal: 'withdrawal', auszahlung: 'withdrawal', dividend: 'dividend', dividende: 'dividend', fee: 'fee', gebühr: 'fee', gebühren: 'fee' };
export function defaultMapping(csv) {
  const columns = Object.fromEntries(TX_FIELDS.map(k => [k, csv.headers.find(h => aliases[k].includes(h.toLowerCase())) || '']));
  const types = [...new Set(csv.rows.map(r => r[csv.headers.indexOf(columns.type)]).filter(Boolean))];
  return { columns, numberFormat: 'dot', dateFormat: 'iso', dividendAmount: 'gross', types: Object.fromEntries(types.map(type => [type, typeAliases[type.toLowerCase()] || ''])) };
}
function number(value, format) {
  const stripped = String(value).trim().replace(/[€$£\s]/g, '');
  const normalized = format === 'de' ? stripped.replace(/\./g, '').replace(',', '.') : stripped.replace(/,/g, '');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) throw Error('transactions_format');
  return Math.abs(Number(normalized));
}
export function mappedTransactions(csv, profile) {
  const { columns } = profile;
  const required = ['id', 'date', 'type', 'amount'];
  if (!required.every(k => csv.headers.includes(columns[k]))) throw Error('transactions_format');
  const selected = Object.values(columns).filter(Boolean);
  if (new Set(selected).size !== selected.length) throw Error('transactions_format');
  const get = (row, k, fallback = '') => columns[k] ? row[csv.headers.indexOf(columns[k])]?.trim() : fallback;
  const quote = value => '"' + String(value).replace(/"/g, '""') + '"';
  const lines = csv.rows.map((row, index) => {
    const readNumber = (key, fallback = '0') => { try { return number(get(row, key, fallback) || fallback, profile.numberFormat); } catch { throw Object.assign(Error('transactions_format'), { issues: [{ line: index + 2, field: key, reason: key }] }); } };
    let date = get(row, 'date');
    if (profile.dateFormat === 'de') { const match = date.match(/^(\d{2})\.(\d{2})\.(\d{4})$/); if (!match) throw Object.assign(Error('transactions_format'), { issues: [{ line: index + 2, field: 'date', reason: 'date' }] }); date = `${match[3]}-${match[2]}-${match[1]}`; }
    const type = profile.types[get(row, 'type')];
    const fee = readNumber('fee');
    let amount = readNumber('amount', '');
    if (type === 'dividend' && profile.dividendAmount === 'net') amount += fee;
    return [get(row, 'id'), date, type, get(row, 'isin'), readNumber('quantity'), amount, fee, get(row, 'currency', 'EUR')].map(quote).join(',');
  });
  return parseTransactions(TX_FIELDS.join(',') + '\n' + lines.join('\n'));
}
