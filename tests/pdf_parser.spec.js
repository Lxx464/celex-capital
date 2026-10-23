import { test, expect } from '@playwright/test';
import { parseWertpapierabrechnung, extractTokensFromContent, parseGermanNumber } from '../src/lib/pdf.js';

test.describe('PDF Statement Parser', () => {
  test('parses German number formats correctly', () => {
    expect(parseGermanNumber('175,50')).toBe(175.5);
    expect(parseGermanNumber('1.755,00')).toBe(1755.0);
    expect(parseGermanNumber('10,0000')).toBe(10.0);
    expect(parseGermanNumber('1.234.567,89')).toBe(1234567.89);
  });

  test('extracts tokens from PDF stream syntax', () => {
    const stream = 'BT /F1 12 Tf [(Trade ) -20 (Republic)] TJ (WERTPAPIERABRECHNUNG) Tj (Kauf) Tj ET';
    const tokens = extractTokensFromContent(stream);
    expect(tokens).toContain('Trade Republic');
    expect(tokens).toContain('WERTPAPIERABRECHNUNG');
    expect(tokens).toContain('Kauf');
  });

  test('parses Trade Republic Wertpapierabrechnung', () => {
    const text = `
TRADE REPUBLIC BANK GMBH
WERTPAPIERABRECHNUNG
ÜBERSICHT
Kauf am 12.03.2026
Gattungsbezeichnung: SAP SE Inhaber-Aktien o.N.
ISIN: DE0007164600
Ausführung: 10,0000 Stk. zu 175,50 EUR
Gesamtbetrag: 1.755,00 EUR
`;
    const holding = parseWertpapierabrechnung(text);
    expect(holding).not.toBeNull();
    expect(holding.isin).toBe('DE0007164600');
    expect(holding.qty).toBe(10);
    expect(holding.buyPrice).toBe(175.5);
    expect(holding.name).toBe('SAP SE Inhaber-Aktien o.N.');
    expect(holding.value).toBe(1755);
  });

  test('parses Scalable Capital Wertpapierabrechnung', () => {
    const text = `
Scalable Capital
Baader Bank AG
Wertpapierabrechnung
Kaufabrechnung
Bezeichnung: Apple Inc.
ISIN: US0378331005
Ausgeführt: 5,0000 Stk.
Ausführungskurs: 190,20 EUR
Endbetrag: 951,00 EUR
`;
    const holding = parseWertpapierabrechnung(text);
    expect(holding).not.toBeNull();
    expect(holding.isin).toBe('US0378331005');
    expect(holding.qty).toBe(5);
    expect(holding.buyPrice).toBe(190.2);
    expect(holding.name).toBe('Apple Inc.');
    expect(holding.value).toBe(951);
  });

  test('ignores sales transactions', () => {
    const text = `
Trade Republic
Wertpapierabrechnung
Verkauf
ISIN: US0378331005
Ausführung: 5 Stk. zu 190,00 EUR
`;
    const holding = parseWertpapierabrechnung(text);
    expect(holding).toBeNull();
  });

  test('parses compressed binary PDF buffer end-to-end', async () => {
    const zlib = await import('zlib');
    const { parsePortfolioPdf } = await import('../src/lib/pdf.js');

    const streamText = `
BT /F1 12 Tf
(TRADE REPUBLIC BANK GMBH) Tj
(WERTPAPIERABRECHNUNG) Tj
(Kauf) Tj
(Gattungsbezeichnung: SAP SE Inhaber-Aktien o.N.) Tj
(ISIN: DE0007164600) Tj
(Ausfuehrung: 10,0000 Stk. zu 175,50 EUR) Tj
ET`;
    const deflated = zlib.deflateSync(Buffer.from(streamText));
    const pdfBuf = Buffer.concat([
      Buffer.from('%PDF-1.4\n1 0 obj\n<< /Length ' + deflated.length + ' /Filter /FlateDecode >>\nstream\r\n'),
      deflated,
      Buffer.from('\r\nendstream\nendobj\n%%EOF'),
    ]);

    const results = await parsePortfolioPdf(pdfBuf.buffer.slice(pdfBuf.byteOffset, pdfBuf.byteOffset + pdfBuf.byteLength));
    expect(results).toHaveLength(1);
    expect(results[0].isin).toBe('DE0007164600');
    expect(results[0].qty).toBe(10);
    expect(results[0].buyPrice).toBe(175.5);
  });
});
