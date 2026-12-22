import { test, expect } from '@playwright/test';
import { readImportFile } from '../src/lib/importFile.js';
import { holdingsFromBookings } from '../src/lib/bookings.js';

// All files here are made up. Only the column names follow the exports of the brokers.
const TR_HEAD = 'datetime,date,account_type,category,type,asset_class,name,symbol,shares,price,amount,fee,tax,currency';
const tr = (...rows) => [TR_HEAD, ...rows.map(([at, category, type, cls, name, isin, shares = '', price = '', amount = '', fee = '']) =>
  [at + 'T10:00:00.000Z', at, 'DEFAULT', category, type, cls, name, isin, shares, price, amount, fee, '', 'EUR'].map(v => `"${v}"`).join(','))].join('\n');
const read = text => readImportFile(text, {});
const brief = r => r.rows.map(h => [h.name, h.isin, h.qty]);
const near = (a, b) => expect(a).toBeCloseTo(b, 6);

test('Trade Republic: purchases minus sales, savings plans and fractions included', () => {
  const r = read(tr(
    ['2026-01-05', 'TRADING', 'BUY', 'STOCK', 'Muster AG', 'DE0007164600', '10', '100', '-1000', '-1'],
    ['2026-02-02', 'TRADING', 'BUY', 'FUND', 'Muster ETF', 'IE00B4L5Y983', '0.5', '80', '-40'],
    ['2026-03-02', 'TRADING', 'BUY', 'FUND', 'Muster ETF', 'IE00B4L5Y983', '0.25', '100', '-25'],
    ['2026-03-05', 'TRADING', 'SELL', 'STOCK', 'Muster AG', 'DE0007164600', '-4', '150', '600', '-1'],
    ['2026-03-06', 'CASH', 'CUSTOMER_INPAYMENT', '', '', '', '', '', '500'],
    ['2026-03-07', 'CASH', 'INTEREST_PAYMENT', '', '', '', '', '', '1.23'],
  ));
  expect(r.kind).toBe('bookings');
  expect(brief(r)).toEqual([['Muster AG', 'DE0007164600', 6], ['Muster ETF', 'IE00B4L5Y983', 0.75]]);
  const [stock, etf] = r.rows;
  near(stock.buyPrice, 100); near(stock.buyCost, 600); near(stock.price, 150);
  near(etf.buyCost, 65); expect(etf.type).toBe('ETF');
  expect(r.bookings).toMatchObject({ broker: 'Trade Republic', from: '2026-01-05', to: '2026-03-07', buys: 3, sells: 1, closed: 0, skipped: 0, unassigned: 0, issues: [] });
});

test('a position that was sold completely is no holding, and nothing left over is an answer of its own', () => {
  const r = read(tr(
    ['2026-01-05', 'TRADING', 'BUY', 'STOCK', 'Muster AG', 'DE0007164600', '10', '100', '-1000'],
    ['2026-01-06', 'TRADING', 'SELL', 'STOCK', 'Muster AG', 'DE0007164600', '-10', '110', '1100'],
  ));
  expect(r.kind).toBe('bookings');
  expect(r.rows).toEqual([]);
  expect(r.bookings).toMatchObject({ closed: 1, issues: [] });
});

test('sales without their purchases are named, never counted', () => {
  const r = read(tr(
    ['2026-01-05', 'TRADING', 'BUY', 'STOCK', 'Ganz AG', 'DE0008404005', '1', '300', '-300'],
    ['2026-01-06', 'TRADING', 'SELL', 'STOCK', 'Halb AG', 'DE0007164600', '-3', '110', '330'],
  ));
  expect(brief(r)).toEqual([['Ganz AG', 'DE0008404005', 1]]);
  expect(r.bookings.issues).toEqual([{ name: 'Halb AG', isin: 'DE0007164600', reason: 'missing', word: 'SELL', date: '2026-01-06' }]);
});

test('a dividend for more shares than were bought shows that the file starts too late', () => {
  const rows = shares => tr(
    ['2026-01-05', 'TRADING', 'BUY', 'STOCK', 'Muster AG', 'DE0007164600', '2', '100', '-200'],
    ['2026-05-05', 'CASH', 'DIVIDEND', 'STOCK', 'Muster AG', 'DE0007164600', shares, '', '4'],
  );
  expect(read(rows('2')).rows).toHaveLength(1);
  const late = read(rows('12'));
  expect(late.rows).toEqual([]);
  expect(late.bookings.issues[0]).toMatchObject({ name: 'Muster AG', reason: 'missing' });
});

test('a split adds shares and leaves the cost as it was', () => {
  const r = read(tr(
    ['2026-01-05', 'TRADING', 'BUY', 'STOCK', 'Muster AG', 'DE0007164600', '2', '1000', '-2000'],
    ['2026-02-05', 'CORPORATE_ACTION', 'STOCK_SPLIT', 'STOCK', 'Muster AG', 'DE0007164600', '18'],
  ));
  expect(r.rows[0].qty).toBe(20);
  near(r.rows[0].buyCost, 2000); near(r.rows[0].buyPrice, 100); near(r.rows[0].price, 100);
});

test('a merger is not guessed', () => {
  const r = read(tr(
    ['2026-01-05', 'TRADING', 'BUY', 'STOCK', 'Muster AG', 'DE0007164600', '2', '100', '-200'],
    ['2026-02-05', 'CORPORATE_ACTION', 'MERGER', 'STOCK', 'Muster AG', 'DE0007164600', '3'],
  ));
  expect(r.rows).toEqual([]);
  expect(r.bookings.issues[0]).toMatchObject({ reason: 'corporate', word: 'MERGER' });
});

const SC_HEAD = 'date;time;status;reference;description;assetType;type;isin;shares;price;amount;fee;tax;currency';
test('Scalable Capital: cancelled orders do not count, newest booking first', () => {
  const r = read([SC_HEAD,
    '2026-04-03;09:12:00;Cancelled;"S4";"Dritte SE";Security;Buy;DE0008404005;3;300,00;-900,00;0,00;0,00;EUR',
    '2026-04-02;09:12:00;Executed;"S3";"Muster SE";Security;Sell;DE0007164600;5;180,00;900,00;0,99;0,00;EUR',
    '2026-03-02;09:12:00;Executed;"S2";"Muster SE";Security;Buy;DE0007164600;8;150,00;-1.200,00;0,99;0,00;EUR',
    '2026-03-01;09:12:00;Executed;"S1";"Einzahlung";Cash;Deposit;;;;2.000,00;0,00;0,00;EUR',
  ].join('\n'));
  expect(brief(r)).toEqual([['Muster SE', 'DE0007164600', 3]]);
  near(r.rows[0].buyCost, 450);
  expect(r.bookings).toMatchObject({ broker: 'Scalable Capital', buys: 1, sells: 1, skipped: 1 });
});

test('other brokers: quantity with a sign and no type column, and a day without a time', () => {
  const degiro = read('Datum,Uhrzeit,Produkt,ISIN,Referenzbörse,Ausführungsort,Anzahl,Kurs,,Wert,Order-ID\n03-02-2026,09:00,MUSTER SE,DE0007164600,XET,XETA,-2,"120,00",EUR,"240,00",b\n02-02-2026,09:00,MUSTER SE,DE0007164600,XET,XETA,5,"100,00",EUR,"-500,00",a');
  expect(brief(degiro)).toEqual([['MUSTER SE', 'DE0007164600', 3]]);
  // Sale and purchase on one day without a time: the purchase came first.
  const day = read('Datum;Typ;Name;ISIN;Stück;Kurs\n02.02.2026;Verkauf;Muster SE;DE0007164600;2;120,00\n02.02.2026;Kauf;Muster SE;DE0007164600;5;100,00');
  expect(brief(day)).toEqual([['Muster SE', 'DE0007164600', 3]]);
});

test('US dates: a day past the 12th or the order of the bookings says which number is the month', () => {
  const file = days => ['Trade Date,Action,Symbol,Quantity,Price,Amount', ...days.map(([d, a, q]) => `${d},${a},MUST,${q},10,100`)].join('\n');
  expect(read(file([['02/20/2026', 'Sell', 1], ['01/05/2026', 'Buy', 3]])).bookings).toMatchObject({ from: '2026-01-05', to: '2026-02-20', issues: [] });
  expect(read(file([['03/05/2026', 'Sell', 1], ['02/09/2026', 'Sell', 1], ['01/07/26', 'Buy', 3]]))).toMatchObject({ rows: [{ qty: 1 }], bookings: { from: '2026-01-07', to: '2026-03-05' } });
  // Both readings are in order: day first, like everywhere outside the US.
  expect(read(file([['09/01/2026', 'Buy', 3], ['05/02/2026', 'Sell', 1], ['01/03/2026', 'Sell', 1]])).bookings).toMatchObject({ from: '2026-01-09', to: '2026-03-01' });
});

test('an account statement without quantities says so instead of showing nothing', () => {
  expect(read('Datum;Buchungsart;Text;Betrag;Saldo\n02.02.2026;Einzahlung;Muster;500,00;500,00\n03.02.2026;Dividende;Muster;5,00;505,00')).toMatchObject({ kind: null, error: 'import_err_transactions' });
  expect(holdingsFromBookings('nur ein Satz')).toBe(null);
});
