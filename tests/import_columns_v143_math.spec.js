import { test, expect } from '@playwright/test';
import { readImportFile, readWithProfile } from '../src/lib/importFile.js';
import { rememberProfile, suggestProfile, validProfiles, MAX_PROFILES } from '../src/lib/importProfiles.js';
import { validatePersonal } from '../src/lib/fullBackup.js';
import { classifyAsset } from '../src/lib/assetClass.js';

const read = (text, profiles = {}) => readImportFile(text, profiles);

test('column names of German banks are recognised', () => {
  const files = {
    ing: ['Depotbewertung;ING\nISIN;Wertpapiername;Stück/Nominale;;Einstandskurs;Währung;Einstandswert;Währung;Kurs;Währung;Kurswert;Währung\nDE0007164600;MUSTER SE;5,00;Stück;100,00;EUR;500,00;EUR;120,00;EUR;600,00;EUR', { qty: 5, buyCost: 500, price: 120, value: 600 }],
    comdirect: ['"Stück/Nom.";"Bezeichnung";"WKN";"Währung";"Akt. Kurs";"Kaufkurs in EUR";"Wert in EUR"\n"5";"MUSTER SE";"716460";"EUR";"120,00";"100,00";"600,00"', { qty: 5, wkn: '716460', price: 120, buyCost: 500, value: 600 }],
    consors: ['ISIN;Bezeichnung;Stück/Nominale;Einstandskurs;Bewertungskurs;Marktwert\nDE0007164600;MUSTER SE;5;100,00;120,00;600,00', { qty: 5, buyPrice: 100, price: 120, value: 600 }],
    degiro: ['Produkt,Symbol/ISIN,Anzahl,Schlußkurs,Wert,,Wert in EUR\nMUSTER SE,DE0007164600,5,"120,00",EUR,"600,00","600,00"', { qty: 5, isin: 'DE0007164600', value: 600 }],
  };
  for (const [name, [text, want]] of Object.entries(files)) {
    const r = read(text);
    expect(r.kind, name).toBe('positions');
    expect(r.rows, name).toHaveLength(1);
    expect(r.rows[0], name).toMatchObject(want);
  }
});

test('titles above the table and the total below it are no positions', () => {
  const r = read('Depot;123\nInhaber;Muster\n\nName;ISIN;Anzahl;Kurs;Wert\nMuster SE;DE0007164600;5;120,00;600,00\nSumme;;;;600,00');
  expect(r.rows.map(h => h.name)).toEqual(['Muster SE']);
});

const IBKR = {
  en: ['Statement,Header,Field Name,Field Value', 'Open Positions,Header,DataDiscriminator,Asset Category,Currency,Symbol,Quantity,Mult,Cost Price,Cost Basis,Close Price,Value,Unrealized P/L,Code', 'Open Positions,Data,Summary,Stocks,USD,MUST,10,1,100,1000,150,1500,500,', 'Open Positions,Data,Lot,Stocks,USD,MUST,10,1,100,1000,150,1500,500,', 'Open Positions,Total,,Stocks,USD,,,,,1000,,1500,500,', 'Financial Instrument Information,Header,Asset Category,Symbol,Description,Conid,Security ID,Listing Exch', 'Financial Instrument Information,Data,Stocks,MUST,MUSTER INC,1,US0378331005,NASDAQ'],
  de: ['Statement,Header,Feldname,Feldwert', 'Offene Positionen,Header,DataDiscriminator,Vermögenswertkategorie,Währung,Symbol,Menge,Multiplikator,Einstands Kurs,Kostenbasis,Schlußkurs,Wert,Unrealisierter G/V,Code', 'Offene Positionen,Data,Summary,Aktien,USD,MUST,10,1,100,1000,150,1500,500,', 'Informationen zum Finanzinstrument,Header,Vermögenswertkategorie,Symbol,Beschreibung,Conid,Wertpapier-ID,Börse', 'Informationen zum Finanzinstrument,Data,Aktien,MUST,MUSTER INC,1,US0378331005,NASDAQ'],
};
for (const [lang, lines] of Object.entries(IBKR)) test(`Interactive Brokers statement (${lang}): price, name and ISIN come from the file`, () => {
  const r = read(lines.join('\n'));
  expect(r.kind).toBe('positions');
  expect(r.currency.code ?? r.currency).toBeTruthy();
  expect(r.rows).toHaveLength(1);
  expect(r.rows[0]).toMatchObject({ name: 'MUSTER INC', isin: 'US0378331005', qty: 10, price: 150, value: 1500, buyCost: 1000 });
});

const ODD = 'Papier;Wieviel;Kostet;Heute\nMuster SE;5;100,00;120,00\nZweite AG;10;50,00;40,00';
test('unknown columns: the user names them once, the next file is read without asking', () => {
  const first = read(ODD);
  expect(first).toMatchObject({ kind: null, ask: true });
  const profile = { kind: 'positions', numberFormat: '', columns: { name: 0, qty: 1, buyPrice: 2, price: 3 } };
  const named = readWithProfile(ODD, first.table, profile);
  expect(named.rows.map(h => [h.name, h.qty, h.buyPrice, h.price])).toEqual([['Muster SE', 5, 100, 120], ['Zweite AG', 10, 50, 40]]);
  const profiles = rememberProfile({}, first.table.signature, profile);
  const next = read(ODD.replace('Zweite AG;10', 'Dritte AG;7'), profiles);
  expect(next.kind).toBe('positions');
  expect(next.rows[1]).toMatchObject({ name: 'Dritte AG', qty: 7 });
  // Another set of columns is another file.
  expect(read(ODD.replace('Heute', 'Jetzt'), profiles).ask).toBe(true);
});

test('an empty template is no question about columns', () => {
  expect(read('Name;ISIN;Anzahl;Kurs\nBeispielzeile (bitte ersetzen);;0;0,00')).toMatchObject({ kind: null, ask: false, error: 'import_err_empty' });
});

test('prose and half a line are no table to name columns for', () => {
  for (const text of ['Hallo,\ndas ist kein Depot.\nGruß', 'nur ein Satz']) expect(read(text)).toMatchObject({ kind: null, table: null, error: 'import_err_empty' });
});

test('saved columns are checked before they are used or restored', () => {
  const profile = { kind: 'positions', numberFormat: 'de', columns: { name: 0, qty: 1, price: 2 } };
  expect(validProfiles({ '3-abc': profile })).toBe(true);
  for (const bad of [{ '3-abc': { ...profile, kind: 'other' } }, { '3-abc': { ...profile, columns: { name: 0 } } }, { '3-abc': { ...profile, columns: { ...profile.columns, evil: 1 } } }, { '3-abc': { ...profile, columns: { ...profile.columns, qty: -1 } } }, { __proto__x: profile }, [profile]]) expect(validProfiles(bad)).toBe(false);
  const key = 'celex_workspace_v1:personal:import.columns';
  expect(() => validatePersonal({ [key]: JSON.stringify({ '3-abc': profile }) })).not.toThrow();
  expect(() => validatePersonal({ [key]: '{"x":1}' })).toThrow();
  let all = {};
  for (let i = 0; i < MAX_PROFILES + 5; i++) all = rememberProfile(all, `3-${i.toString(16)}`, profile);
  expect(Object.keys(all)).toHaveLength(MAX_PROFILES);
  expect(all['3-0']).toBeUndefined();
});

test('the column mapper starts with what Celex recognised', () => {
  expect(suggestProfile(['Datum', 'Vorgang', 'Wertpapier', 'Stück', 'Wieviel'])).toMatchObject({ kind: 'bookings', columns: { date: 0, kind: 1, name: 2, qty: 3 } });
  expect(suggestProfile(['Papier', 'Stück', 'Kurs'])).toMatchObject({ kind: 'positions', columns: { qty: 1, price: 2 } });
});

test('a file that names the kind of security beats a guess by name', () => {
  expect(classifyAsset({ name: 'Netflix', type: 'Stock' })).toBe('asset_stock');
  expect(classifyAsset({ name: 'Muster Coin', type: 'Crypto' })).toBe('asset_crypto');
});
