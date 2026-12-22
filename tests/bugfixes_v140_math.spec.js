import { test, expect } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import { parsePortfolioPdf, parseWertpapierabrechnung } from '../src/lib/pdf.js';

// Layout of a purchase statement, with made-up data.
const LINES = ['TRADE REPUBLIC BANK GMBH', 'WERTPAPIERABRECHNUNG', 'Market-Order Kauf am 02.02.2026, um 12:14 Uhr.', 'POSITION ANZAHL PREIS BETRAG',
  'Muster AG 4 Stk. 121,20 EUR 484,80 EUR', 'ISIN: DE0007164600', 'GESAMT 484,80 EUR', 'Fremdkostenzuschlag -1,00 EUR'];

/** A minimal PDF file with one page of text for each entry of `pages`. */
function pdfFile(pages, compressed) {
  const parts = [Buffer.from('%PDF-1.4\n')];
  pages.forEach((lines, i) => {
    const content = Buffer.from(`BT /F1 11 Tf 50 780 Td 16 TL ${lines.map(l => `(${l}) Tj T*`).join(' ')} ET`, 'latin1');
    const body = compressed ? deflateSync(content) : content;
    parts.push(Buffer.from(`${i + 1} 0 obj\n<</Length ${body.length}${compressed ? '/Filter/FlateDecode' : ''}>>\nstream\n`), body, Buffer.from('\nendstream\nendobj\n'));
  });
  return new Uint8Array(Buffer.concat([...parts, Buffer.from('%%EOF')])).buffer;
}

for (const compressed of [true, false]) {
  test(`a purchase in a PDF file counts once (${compressed ? 'compressed' : 'uncompressed'})`, async () => {
    const expected = [expect.objectContaining({ name: 'Muster AG', isin: 'DE0007164600', qty: 4, buyPrice: 121.2, buyCost: 484.8 })];
    expect(await parsePortfolioPdf(pdfFile([LINES], compressed))).toEqual(expected);
    // The same page twice, such as a copy for the files.
    expect(await parsePortfolioPdf(pdfFile([LINES, LINES], compressed))).toEqual(expected);
  });
}

test('several rows are added up only when the printed total is their sum', () => {
  const rows = total => [...LINES.slice(0, 4), 'Muster AG 4 Stk. 10,00 EUR 40,00 EUR', 'Muster AG 6 Stk. 20,00 EUR 120,00 EUR', 'ISIN: DE0007164600', total].join('\n');
  expect(parseWertpapierabrechnung(rows('GESAMT 160,00 EUR'))).toMatchObject({ qty: 10, buyPrice: 16 });
  expect(parseWertpapierabrechnung(rows('GESAMT 40,00 EUR'))).toMatchObject({ qty: 4, buyPrice: 10 });
});
