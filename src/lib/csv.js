function parseDE(s) {
  if (!s || !s.trim() || ['-','N/A','--','n/a'].includes(s.trim())) return 0;
  let clean = s.trim().replace(/[$€£¥%+]/g, '');
  if (!clean || clean === '-') return 0;
  const lastComma = clean.lastIndexOf(','), lastDot = clean.lastIndexOf('.');
  if (lastComma > lastDot) clean = clean.replace(/\./g, '').replace(',', '.');
  else clean = clean.replace(/,/g, '');
  return parseFloat(clean) || 0;
}

export function parsePortfolioCSV(text) {
  const rawLines = text.trim().split(/\r?\n/).filter(l => l.trim());
  if (rawLines.length < 2) return [];

  const isIBKR = rawLines.some(l => /^"?Open Positions,"?Header|^"?Positions,"?Header/.test(l));
  if (isIBKR) {
    const hdrLine = rawLines.find(l => /^"?Open Positions,"?Header|^"?Positions,"?Header/.test(l));
    if (!hdrLine) return [];
    const parts = hdrLine.split(',').map(p => p.trim().replace(/^"(.*)"$/, '$1'));
    const colNames = parts.slice(2);
    const si = n => colNames.indexOf(n);
    const [symIdx,descIdx,qtyIdx,markPriceIdx,markValueIdx,costPriceIdx,costBasisIdx] =
      ['Symbol','Description','Quantity','Mark Price','Mark Value','Cost Price','Cost Basis'].map(si);
    const dataLines = rawLines.filter(l => /^"?Open Positions,"?Data,"?Summary|^"?Positions,"?Data/.test(l));
    return dataLines.map(line => {
      const cells = line.split(',').map(c => c.trim().replace(/^"(.*)"$/, '$1'));
      const data = cells.slice(2);
      const sym = symIdx >= 0 ? data[symIdx] : '';
      if (!sym || sym === 'Symbol' || sym === 'Total') return null;
      const qty = parseDE(data[qtyIdx]), price = parseDE(data[markPriceIdx]);
      const value = parseDE(data[markValueIdx]), buyPrice = parseDE(data[costPriceIdx]);
      const buyCost = parseDE(data[costBasisIdx]);
      return { name: descIdx >= 0 ? data[descIdx] : sym, isin: '', wkn: sym, type: 'Asset',
        qty, buyPrice, buyCost, price, priceDate: '', value,
        gainEur: value - buyCost, gainPct: buyCost > 0 ? (value - buyCost) / buyCost * 100 : 0 };
    }).filter(Boolean);
  }

  const firstLine = rawLines[0];
  const sc = (firstLine.match(/;/g)||[]).length, cc = (firstLine.match(/,/g)||[]).length;
  const delimiter = sc >= cc ? ';' : ',';
  let startIdx = 0;
  if (!/isin|symbol|name|bezeichnung|beschreibung|holding|produkt|titel/i.test(rawLines[0])) {
    const hIdx = rawLines.findIndex(l => /isin|symbol|name|bezeichnung|holding|produkt|titel/i.test(l));
    if (hIdx > 0) startIdx = hIdx;
  }
  const lines = rawLines.slice(startIdx);
  const headers = lines[0].split(delimiter).map(h => h.trim().replace(/^"(.*)"$/, '$1').replace(/^﻿/, ''));

  const isZero = headers.includes('Kaufkurs') && headers.includes('Erfolg [EUR]');
  const isScalable = headers.includes('Bezeichnung') && headers.includes('Einstandskurs') && headers.includes('Einstandswert');
  const isTR = !isZero && !isScalable && headers.some(h => /durchschn|ø\s*kaufpreis|avg\.?\s*buy/i.test(h));
  const isRobinhood = headers.includes('Average Buy Price') && headers.includes('Equity') && headers.includes('Symbol');
  const isFidelity = headers.includes('Average Cost Basis') && headers.includes('Description') && (headers.includes('Current Value') || headers.includes('Last Price'));
  const isSchwab = headers.includes('Security Type') && headers.includes('Market Value') && headers.includes('Symbol');
  const isWebull = headers.includes('Cost/Share') && headers.includes('Market Price') && headers.includes('Market Value');

  return lines.slice(1).map(line => {
    if (!line.trim()) return null;
    const cells = line.split(delimiter).map(c => c.trim().replace(/^"(.*)"$/, '$1'));
    const r = {};
    headers.forEach((h, i) => { r[h] = cells[i] ?? ''; });

    if (isZero) {
      if (!r['Name']) return null;
      return { name:r['Name'], isin:r['ISIN'], wkn:r['WKN'], type:r['Art'],
        qty:parseDE(r['Anzahl']), buyPrice:parseDE(r['Kaufkurs']), buyCost:parseDE(r['Kaufwert']),
        price:parseDE(r['Kurs']), priceDate:r['Kursdatum']||'', value:parseDE(r['Wert']),
        gainPct:parseDE(r['Erfolg [%]']), gainEur:parseDE(r['Erfolg [EUR]']) };
    }
    if (isScalable) {
      if (!r['Bezeichnung']) return null;
      return { name:r['Bezeichnung'], isin:r['ISIN'], wkn:r['WKN'], type:'Asset',
        qty:parseDE(r['Anzahl']), buyPrice:parseDE(r['Einstandskurs']), buyCost:parseDE(r['Einstandswert']),
        price:parseDE(r['Kurs']), priceDate:'', value:parseDE(r['Kurswert']),
        gainPct:parseDE(r['Erfolg relativ']), gainEur:parseDE(r['Erfolg absolut']) };
    }
    if (isTR) {
      const nameK = headers.find(h => /^(name|titel|wertpapier|security)$/i.test(h));
      const qtyK = headers.find(h => /^(anzahl|stückzahl|stk\.|menge|shares)$/i.test(h));
      const buyPK = headers.find(h => /kaufpreis|einstandskurs|avg.*buy|cost.*share/i.test(h));
      const priceK = headers.find(h => /^(kurs|aktueller.*kurs|preis|mark.*price|last.*price)$/i.test(h));
      const valueK = headers.find(h => /^(kurswert|marktwert|aktueller.*wert|wert|market.*value|equity)$/i.test(h));
      const gainEK = headers.find(h => /absolut.*gewinn|gewinn.*absolut|unrealized.*p&l$/i.test(h));
      const gainPK = headers.find(h => /relativ.*gewinn|gewinn.*relativ|p&l%/i.test(h));
      if (!nameK || !qtyK || !r[nameK]) return null;
      const qty = parseDE(r[qtyK]), price = priceK ? parseDE(r[priceK]) : 0;
      const buyPrice = buyPK ? parseDE(r[buyPK]) : 0;
      const value = valueK ? parseDE(r[valueK]) : qty * price;
      const buyCost = qty * buyPrice;
      return { name:r[nameK], isin:r['ISIN']||'', wkn:r['WKN']||'', type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur: gainEK ? parseDE(r[gainEK]) : value - buyCost,
        gainPct: gainPK ? parseDE(r[gainPK]) : (buyCost > 0 ? (value-buyCost)/buyCost*100 : 0) };
    }
    if (isRobinhood) {
      if (!r['Symbol'] || r['Symbol']==='Symbol') return null;
      const qty=parseDE(r['Quantity']), buyPrice=parseDE(r['Average Buy Price']), value=parseDE(r['Equity']);
      const buyCost=qty*buyPrice;
      return { name:r['Name']||r['Symbol'], isin:'', wkn:r['Symbol'], type:r['Type']||'Asset',
        qty, buyPrice, buyCost, price:qty>0?value/qty:0, priceDate:'', value,
        gainEur:value-buyCost, gainPct:buyCost>0?(value-buyCost)/buyCost*100:0 };
    }
    if (isFidelity) {
      if (!r['Symbol']||r['Symbol']==='Symbol'||r['Symbol']==='Pending Activity') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Last Price']), value=parseDE(r['Current Value']);
      const buyPrice=parseDE(r['Average Cost Basis']), buyCost=parseDE(r['Cost Basis Total'])||qty*buyPrice;
      return { name:r['Description']||r['Symbol'], isin:'', wkn:r['Symbol'], type:r['Type']||'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:parseDE(r['Total Gain/Loss Dollar'])||value-buyCost,
        gainPct:parseDE(r['Total Gain/Loss Percent'])||(buyCost>0?(value-buyCost)/buyCost*100:0) };
    }
    if (isSchwab) {
      if (!r['Symbol']||r['Symbol']==='Symbol'||r['Symbol']==='Cash & Cash Investments') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Price']), value=parseDE(r['Market Value']);
      const buyCost=parseDE(r['Cost Basis']), buyPrice=qty>0?buyCost/qty:0;
      return { name:r['Description']||r['Symbol'], isin:'', wkn:r['Symbol'], type:r['Security Type']||'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:parseDE(r['Gain/Loss $']), gainPct:parseDE(r['Gain/Loss %']) };
    }
    if (isWebull) {
      if (!r['Symbol']||r['Symbol']==='Symbol') return null;
      const qty=parseDE(r['Quantity']), price=parseDE(r['Market Price']), value=parseDE(r['Market Value']);
      const buyPrice=parseDE(r['Cost/Share']), buyCost=parseDE(r['Total Cost']);
      return { name:r['Name']||r['Symbol'], isin:'', wkn:r['Symbol'], type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:parseDE(r['Unrealized P&L']), gainPct:parseDE(r['Unrealized P&L%']) };
    }

    const nameKey = headers.find(h => /^(name|bezeichnung|instrument|titel|description|symbol|produkt|holding|wertpapier|security\s*description)$/i.test(h));
    const isinKey = headers.find(h => /^isin$/i.test(h));
    const qtyKey = headers.find(h => /^(anzahl|quantity|qty|st[üu]ck|shares?|bestand|position|nom\.)$/i.test(h)||/stk\.\s*\/\s*nom/i.test(h));
    const priceKey = headers.find(h => /^(kurs|price|last\s*price|market\s*price|quote|share\s*price)$/i.test(h));
    const buyPriceKey = headers.find(h => /^(kaufkurs|einstandskurs|einstandspreis|buy\s*price|avg\.?\s*(buy\s*)?price|average\s*(buy|cost)\s*(basis|price)?|cost\s*(\/|per)\s*share)$/i.test(h));
    const buyCostKey = headers.find(h => /^(kaufwert|einstandswert|cost(\s*basis)?(\s*total)?|total\s*cost|gesamter\s*einstand)$/i.test(h));
    const valueKey = headers.find(h => /^(wert|kurswert|value|current\s*value|market\s*value|equity|total\s*value|gesamt)$/i.test(h));
    const gainEKey = headers.find(h => /^(erfolg\s*\[eur\]|gewinn|gain\s*\/\s*loss\s*\$?|unrealized\s*p&l|gesamtergebnis|kursgewinn)$/i.test(h));
    const gainPKey = headers.find(h => /^(erfolg\s*\[%\]|rendite|gain\s*\/\s*loss\s*%|unrealized\s*p&l%|p&l\s*%)$/i.test(h));
    if (nameKey && qtyKey && r[nameKey]) {
      const qty=parseDE(r[qtyKey]), price=priceKey?parseDE(r[priceKey]):0;
      const buyPrice=buyPriceKey?parseDE(r[buyPriceKey]):price;
      const buyCost=buyCostKey?parseDE(r[buyCostKey]):qty*buyPrice;
      const value=valueKey?parseDE(r[valueKey]):qty*price;
      return { name:r[nameKey], isin:isinKey?r[isinKey]:'', wkn:r['WKN']||r['Symbol']||'', type:'Asset',
        qty, buyPrice, buyCost, price, priceDate:'', value,
        gainEur:gainEKey?parseDE(r[gainEKey]):value-buyCost,
        gainPct:gainPKey?parseDE(r[gainPKey]):(buyCost>0?(value-buyCost)/buyCost*100:0) };
    }
    return null;
  }).filter(Boolean);
}
