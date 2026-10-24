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
