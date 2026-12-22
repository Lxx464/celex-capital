import { test, expect } from '@playwright/test';
import { parsePortfolioCSV, templateCSVLines, looksLikeTransactions, TEMPLATE_EXAMPLE_NAME } from '../src/lib/csv.js';
import { BROKER_GUIDES } from '../src/data/brokerGuides.js';

test('every broker template downloads as a CSV the import reads once filled in', () => {
  for (const b of BROKER_GUIDES.filter(g => g.csvTemplate)) {
    const text = templateCSVLines(b.csvTemplate).join('\n');
    expect(parsePortfolioCSV(text), b.id + ' example row').toEqual([]);
    const rows = parsePortfolioCSV(text.replaceAll(TEMPLATE_EXAMPLE_NAME, 'Test ETF'));
    expect(rows, b.id).toHaveLength(1);
    expect(rows[0].qty, b.id).toBe(10);
    expect(rows[0].value, b.id).toBe(1000);
  }
});

test('tab-separated holdings are read', () => {
  expect(parsePortfolioCSV('Name\tISIN\tAnzahl\tKurs\nTest ETF\tIE00B4L5Y983\t10\t100,5')[0]).toMatchObject({ name: 'Test ETF', qty: 10, price: 100.5 });
});

test('booking lists are told apart from holdings lists', () => {
  expect(looksLikeTransactions('﻿Datum;Typ;Betrag\n2026-01-02;Kauf;1')).toBe(true);
  expect(looksLikeTransactions('id,date,type,isin,quantity,amount,fee,currency')).toBe(true);
  expect(looksLikeTransactions('Name;ISIN;Stück;Kurs')).toBe(false);
});

test('broker transaction exports are recognised before they are read as holdings', () => {
  for (const [name, text] of Object.entries({
    scalable: 'date;time;status;reference;description;assetType;type;isin;shares;price;amount;fee;tax;currency\n2026-04-02;09:12:00;Executed;"SCAL2";"SAP";Security;Sell;DE0007164600;5;180,00;900,00;0,99;12,00;EUR\n2026-04-03;09:12:00;Cancelled;"SCAL3";"Allianz";Security;Buy;DE0008404005;3;300,00;-900,00;0,00;0,00;EUR',
    tradeRepublic: '"datetime","date","account_type","category","type","asset_class","name","symbol","shares","price"\n"2026-03-02T09:12:00Z","2026-03-02","DEFAULT","TRADING","BUY","STOCK","Apple","US0378331005","2","200"\n"2026-03-03T09:12:00Z","2026-03-03","DEFAULT","CASH","CUSTOMER_INPAYMENT","","","","",""',
    trading212: 'Action,Time,ISIN,Ticker,Name,No. of shares,Price / share\nMarket buy,2026-01-02 09:00:00,US0378331005,AAPL,Apple,1,200',
    degiro: 'Datum,Uhrzeit,Produkt,ISIN,Referenzbörse,Ausführungsort,Anzahl,Kurs,,Wert,Order-ID\n02-01-2026,09:00,APPLE INC,US0378331005,NDQ,XNAS,-2,200,USD,400,abc',
    preamble: 'Kontoauszug\n\nBuchungstag;Vorgang;Bezeichnung;ISIN;Stück;Kurs\n02.01.2026;Kauf;SAP;DE0007164600;5;120,00',
  })) expect(looksLikeTransactions(text), name).toBe(true);
});

test('a holdings list with a date and a type column is not a booking list', () => {
  expect(looksLikeTransactions('Name;ISIN;Typ;Anzahl;Kurs;Datum\nSAP;DE0007164600;Aktie;5;120,00;02.01.2026\niShares;IE00B4L5Y983;ETF;5;100,00;02.01.2026')).toBe(false);
  expect(looksLikeTransactions('Datum;Typ;Name;ISIN;Anzahl;Einstandskurs;Kurs\n02.01.2026;Kauf;SAP;DE0007164600;5;100,00;120,00')).toBe(false);
  expect(looksLikeTransactions('Open Positions,Header,DataDiscriminator,Asset Category,Currency,Symbol,Quantity\nTrades,Header,Date/Time,Type,Order ID')).toBe(false);
});
