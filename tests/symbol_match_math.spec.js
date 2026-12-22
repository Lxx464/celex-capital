import { test, expect } from '@playwright/test';
import { matchesByName, searchName } from '../src/lib/nameMatch.js';
import { symbolOf, knownSymbol, isinToSymbol } from '../src/lib/market.js';

// Names, types and order as Yahoo's search returned them on 22.12.2026.
const q = (symbol, quoteType, shortname, longname) => ({ symbol, quoteType, shortname, longname });
const GMIX = q('GMIX', 'EQUITY', null, 'iShares Macro AlphaBeta Active ETF');
const AMPHENOL = q('APH-USD.SW', 'EQUITY', 'AMPHENOL CORP.  A DL-,001', null);
const SIEMENS = [q('ENR.DE', 'EQUITY', 'Siemens Energy AG             N', 'Siemens Energy AG'), q('SIE.DE', 'EQUITY', 'SIEMENS AG                    N', 'Siemens Aktiengesellschaft'), q('SHL.DE', 'EQUITY', 'Siemens Healthineers AG       N', 'Siemens Healthineers AG')];
const BERKSHIRE = [q('BRK-B', 'EQUITY', 'Berkshire Hathaway Inc. New', 'Berkshire Hathaway Inc.'), q('SBRKB=F', 'FUTURE', 'Berkshire Hathaway Inc Stock Fu', null), q('BRK-A', 'EQUITY', 'Berkshire Hathaway Inc.', 'Berkshire Hathaway Inc.')];
const symbols = (name, quotes) => matchesByName(name, quotes).map(x => x.symbol);

/** Replaces search and localStorage for one test. */
function mock(search) {
  const store = new Map(), asked = [], before = globalThis.fetch;
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  globalThis.fetch = async url => {
    const term = new URL(url, 'http://x').searchParams.get('q');
    asked.push(term);
    return Response.json({ quotes: search[term] || [] });
  };
  return { store, asked, restore: () => { globalThis.fetch = before; delete globalThis.localStorage; } };
}

test('a similar name is not the same security', () => {
  expect(symbols('Alphabet A', [GMIX])).toEqual([]);
  expect(symbols('ALPHABET INC.CL.A DL-,001', [AMPHENOL])).toEqual([]);
  expect(symbols('NVIDIA CORP. DL-,001', [AMPHENOL])).toEqual([]);
  expect(symbols('Siemens', SIEMENS)).toEqual(['SIE.DE']);
  expect(symbols('Siemens Energy', SIEMENS)).toEqual(['ENR.DE']);
  expect(symbols('MSCI World', [q('IWDA.AS', 'ETF', 'iShares Core MSCI World UCITS E', 'iShares Core MSCI World UCITS ETF USD (Acc)')])).toEqual([]);
  expect(symbols('CoinShares Bitcoin', [q('WGMI', 'ETF', null, 'CoinShares Bitcoin Mining and Digital Power ETF'), q('BITC.PA', 'ETF', 'CoinShares Bitcoin ETP', null)])).toEqual(['BITC.PA']);
});

test('names shortened by a broker still match', () => {
  expect(symbols('BAY.MOTOREN WERKE AG ST', [q('BMW.DE', 'EQUITY', 'BAYERISCHE MOTOREN WERKE AG   S', 'Bayerische Motoren Werke Aktiengesellschaft')])).toEqual(['BMW.DE']);
  expect(symbols('Münchener Rück', [q('MUV2.DE', 'EQUITY', 'MUENCHENER RUECKVERS.-GES. AG N', 'Münchener Rückversicherungs-Gesellschaft Aktiengesellschaft in München')])).toEqual(['MUV2.DE']);
  expect(symbols('JPMorgan', [q('JPM', 'EQUITY', 'JP Morgan Chase & Co.', 'JPMorgan Chase & Co.'), q('JEPI', 'ETF', null, 'JPMorgan Equity Premium Income ETF')])).toEqual(['JPM']);
  expect(symbols('Meta', [q('CRML', 'EQUITY', null, 'Critical Metals Corp.'), q('META', 'EQUITY', null, 'Meta Platforms, Inc.')])).toEqual(['META']);
});

test('share classes, distribution policy and receipts are kept apart', () => {
  expect(symbols('Berkshire Hathaway', BERKSHIRE)).toEqual([]); // A or B: 1,500 times the price
  expect(symbols('BERKSHIRE HATHAWAY INC, CL B', BERKSHIRE)).toEqual(['BRK-B']);
  const world = [q('VWCE.DE', 'ETF', null, 'Vanguard FTSE All-World UCITS ETF USD Accumulation'), q('VGWL.DE', 'ETF', null, 'Vanguard FTSE All-World UCITS ETF USD Distributing')];
  expect(symbols('Vanguard FTSE All-World (Dist)', world)).toEqual(['VGWL.DE']);
  expect(symbols('Vanguard FTSE All-World (Acc)', world)).toEqual(['VWCE.DE']);
  expect(symbols('Taiwan Semiconductor', [q('TSFA.F', 'EQUITY', 'TAIWAN SEMICON.MANU.ADR/5', null)])).toEqual([]);
  expect(symbols('TAIWAN SEMICON.MANU.ADR/5', [q('TSFA.F', 'EQUITY', 'TAIWAN SEMICON.MANU.ADR/5', null)])).toEqual(['TSFA.F']);
});

test('search term leaves out what brokers add to a name', () => {
  expect(searchName('ALPHABET INC.CL.A DL-,001')).toBe('ALPHABET');
  expect(searchName('Münchener Rück')).toBe('Muenchener Rueck');
  expect(searchName('SAP SE O.N.')).toBe('SAP');
});

test('Alphabet A resolves by ISIN and never by a similar name', async () => {
  const m = mock({ 'ALPHABET A': [GMIX] });
  try {
    m.store.set('isin_ALPHABET A', 'GMIX'); // cached by v133 and older
    expect(knownSymbol({ name: 'Alphabet A' })).toBe('');
    expect(await symbolOf({ isin: 'US02079K3059', wkn: '', name: 'Alphabet A' })).toBe('ABEA.DE');
    expect(await symbolOf({ isin: 'XS0000000001', wkn: '', name: 'Alphabet A' })).toBeNull();
  } finally { m.restore(); }
});

test('a WKN never becomes a foreign ticker, a ticker of another exchange is checked by name', async () => {
  const m = mock({
    716460: [q('716460.TWO', 'EQUITY', null, null)], 'SAP SE O.N.': [], SAP: [q('SAP', 'EQUITY', 'SAP SE', 'SAP SE'), q('SAP.DE', 'EQUITY', 'SAP SE', 'SAP SE')],
    ENR: [q('ENR', 'EQUITY', 'Energizer Holdings, Inc.', 'Energizer Holdings, Inc.'), SIEMENS[0]],
    'BRK-B': [BERKSHIRE[0]], VTI: [q('VTI', 'ETF', null, 'Vanguard Total Stock Market Index Fund ETF Shares')],
  });
  try {
    expect(await symbolOf({ wkn: '716460', name: 'SAP SE O.N.' })).toBe('SAP.DE');
    expect(knownSymbol({ wkn: '716460', name: 'SAP SE O.N.' })).toBe('SAP.DE');
    expect(await symbolOf({ wkn: 'ENR', name: 'SIEMENS ENERGY AG' })).toBe('ENR.DE');
    m.store.clear();
    expect(await symbolOf({ wkn: 'ENR', name: 'ENERGIZER HOLDINGS INC' })).toBe('ENR');
    expect(await symbolOf({ wkn: 'BRK B', name: 'BERKSHIRE HATHAWAY INC, CL B' })).toBe('BRK-B');
    expect(await symbolOf({ wkn: 'VTI', name: 'VANGUARD INDEX FDS TOTAL STK MKT' })).toBe('VTI');
  } finally { m.restore(); }
});

test('cash and metal rows are no companies, a name without a match is not searched every minute', async () => {
  const m = mock({ CASH: [q('CASH', 'EQUITY', 'Pathward Financial, Inc.', null)], GOLD: [q('GOLD', 'EQUITY', 'Gold.com, Inc.', null)], BMW: [q('BMW.DE', 'EQUITY', 'BAYERISCHE MOTOREN WERKE AG   S', null)] });
  try {
    expect(await symbolOf({ name: 'Cash' })).toBeNull();
    expect(await symbolOf({ name: 'GOLD' })).toBeNull();
    expect(await symbolOf({ name: 'BMW' })).toBe('BMW.DE');
    expect(await symbolOf({ name: 'Unbekanntes Papier' })).toBeNull();
    const before = m.asked.length;
    expect(await symbolOf({ name: 'Unbekanntes Papier' })).toBeNull();
    expect(m.asked.length).toBe(before);
  } finally { m.restore(); }
});

test('an ISIN listed only as a "mutual fund" gets its quote', async () => {
  const m = mock({ DE000EWG2LD7: [q('EWG2.SG', 'MUTUALFUND', 'EUWAX Gold II', 'EUWAX Gold II')] });
  try { expect(await isinToSymbol('DE000EWG2LD7')).toBe('EWG2.SG'); } finally { m.restore(); }
});
