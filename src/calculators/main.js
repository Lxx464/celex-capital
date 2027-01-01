import { fmtInput, fmtNum, fmtPercent, isGermanNumbers, parseInput, setNumberLocale } from '../lib/numfmt';
import { projectScenario } from '../lib/projection';
import { advanceLumpSum, averagePrice, capitalForIncome, dividendIncome, moneyWithoutSelling, rebalance, sharesForAverage } from './math';

/**
 * Behaviour of the public calculators (rechner/, en/calculators/). The pages
 * are complete without it: they carry the results of their preset values,
 * which tests/calculators.spec.js compares with what this script computes.
 *
 * A form names its calculator in `data-calc`, its fields in `data-in` and its
 * results in `data-out`. Nothing that is typed leaves the page.
 */
setNumberLocale(document.documentElement.lang);

const TEXT = {
  de: {
    range: (label, min, max) => `${label}: bitte eine Zahl von ${min} bis ${max} eingeben.`,
    buy: n => `Kauf ${n}`, position: n => `Position ${n}`, remove: what => `${what} entfernen`,
    skipped: n => `Kauf ${n} zählt noch nicht: Stück und Kurs fehlen.`,
    noBuys: 'Trage mindestens einen Kauf mit Stück und Kurs ein.',
    extra: (target, price, shares, cost) => `Für einen Durchschnitt von ${target} müsstest du beim Kurs von ${price} noch ${shares} Stück kaufen. Das kostet ${cost}, ohne Gebühren.`,
    reached: 'Dein Durchschnitt liegt schon beim Wunschwert.',
    unreachable: (target, price, average) => `${target} erreichst du mit einem Kauf zu ${price} nicht. Ein Nachkauf zieht den Durchschnitt nur in Richtung des Kaufkurses, hier also von ${average} in Richtung ${price}.`,
    noExtra: 'Trage den aktuellen Kurs und deinen Wunsch-Durchschnitt ein, dann siehst du die nötige Stückzahl.',
    noYield: 'Ohne Dividendenrendite gibt es keine Ausschüttung.',
    sum: sum => `Die Ziele ergeben zusammen ${sum}. Bitte auf 100\u202F% bringen.`,
    noValues: 'Trage mindestens einen Wert oder neues Geld ein.',
    spread: money => `So verteilst du ${money}`, trades: 'Diese Käufe und Verkäufe stellen dein Ziel her',
    onTarget: 'Danach entspricht dein Depot genau dem Ziel.',
    without: money => `Ganz ohne Verkauf erreichst du das Ziel mit ${money} neuem Geld.`,
    never: 'Ganz ohne Verkauf ist das Ziel nicht erreichbar, weil eine Position den Zielanteil 0\u202F% hat.',
    fund: n => `Fonds ${n}`,
    skippedFund: n => `Fonds ${n} zählt noch nicht: Stück und beide Kurse müssen ausgefüllt sein.`,
    noFunds: 'Trage mindestens einen Fonds mit Stück und beiden Kursen ein.',
    fundTax: taxable => `Davon steuerpflichtig: ${taxable}`,
    fundWhy: { noGain: 'Kein Plus im Jahr, deshalb keine Vorabpauschale', paidOut: 'Die Ausschüttung deckt den Basisertrag, deshalb keine Vorabpauschale', capped: 'Auf den Wertzuwachs begrenzt.' },
    due: (tax, taxable) => `Halte ${tax} auf dem Verrechnungskonto bereit. Abgebucht wird nichts, wenn dein Freistellungsauftrag noch ${taxable} frei hat.`,
    covered: left => `Dein Pauschbetrag deckt alles ab, es wird nichts abgebucht. Danach sind noch ${left} frei.`,
    nothingDue: 'Für diese Fonds fällt keine Vorabpauschale an.',
    buyWord: 'Kaufen', sellWord: 'Verkaufen',
    now: 'Heute', target: 'Ziel', after: 'Danach', noTrade: 'nichts tun',
    year: n => (n === 1 ? '1 Jahr' : `${n} Jahre`),
    at: (year, wealth, paid) => `Nach ${year}${/^1 /.test(year) ? '' : 'n'}: ${wealth}, davon ${paid} eingezahlt`,
    chart: (year, wealth, paid) => `Vermögen über ${year}: am Ende ${wealth}, eingezahlt ${paid}`,
  },
  en: {
    range: (label, min, max) => `${label}: please enter a number from ${min} to ${max}.`,
    buy: n => `Buy ${n}`, position: n => `Position ${n}`, remove: what => `Remove ${what.toLowerCase()}`,
    skipped: n => `Buy ${n} is not counted yet: shares and price are missing.`,
    noBuys: 'Enter at least one buy with shares and price.',
    extra: (target, price, shares, cost) => `For an average of ${target} you would have to buy ${shares} more shares at ${price}. That costs ${cost}, without fees.`,
    reached: 'Your average is already at the value you want.',
    unreachable: (target, price, average) => `A buy at ${price} cannot get you to ${target}. Buying more only pulls the average towards the new price, here from ${average} towards ${price}.`,
    noExtra: 'Enter the current price and the average you want to see how many shares it takes.',
    noYield: 'Without a dividend yield there is no income.',
    sum: sum => `The targets add up to ${sum}. Please bring them to 100%.`,
    noValues: 'Enter at least one value or some new money.',
    spread: money => `How to split ${money}`, trades: 'These buys and sells restore your target',
    onTarget: 'After that, your portfolio matches the target exactly.',
    without: money => `Without selling anything, you reach the target with ${money} of new money.`,
    never: 'The target cannot be reached without selling, because one position has a target of 0%.',
    fund: n => `Fund ${n}`,
    skippedFund: n => `Fund ${n} is not counted yet: shares and both prices are needed.`,
    noFunds: 'Enter at least one fund with shares and both prices.',
    fundTax: taxable => `Taxable part: ${taxable}`,
    fundWhy: { noGain: 'No gain in the year, so nothing is due', paidOut: 'The payouts cover the base return, so nothing is due', capped: 'Capped at the gain of the year.' },
    due: (tax, taxable) => `Keep ${tax} ready in your cash account. Nothing is collected if your exemption order still has ${taxable} left.`,
    covered: left => `Your allowance covers everything, so nothing is collected. After that, ${left} of it is left.`,
    nothingDue: 'No Vorabpauschale is due for these funds.',
    buyWord: 'Buy', sellWord: 'Sell',
    now: 'Today', target: 'Target', after: 'After', noTrade: 'leave as is',
    year: n => (n === 1 ? '1 year' : `${n} years`),
    at: (year, wealth, paid) => `After ${year}: ${wealth}, of which ${paid} paid in`,
    chart: (year, wealth, paid) => `Wealth over ${year}: ${wealth} at the end, ${paid} paid in`,
  },
};
const T = isGermanNumbers() ? TEXT.de : TEXT.en;

const form = document.querySelector('[data-calc]');
const $ = selector => form.querySelector(selector);
const $$ = selector => [...form.querySelectorAll(selector)];
const field = name => $(`[data-in="${name}"]`);

/* ── Numbers ───────────────────────────────────────────── */

const currency = () => field('currency')?.value || 'EUR';
const money = (value, digits = 2) => new Intl.NumberFormat(isGermanNumbers() ? 'de-DE' : 'en-US', { style: 'currency', currency: currency(), minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(value) < 0.5 / 10 ** digits ? 0 : value);
const signed = value => (value > 0 ? '+' : '') + money(value);
const quantity = value => new Intl.NumberFormat(isGermanNumbers() ? 'de-DE' : 'en-US', { maximumFractionDigits: 4 }).format(value);

const limit = (input, name) => Number(input.dataset[name]);

/** The number in a field; an empty optional field is 0, anything unusable NaN. */
function read(input) {
  if (input.tagName === 'SELECT') return Number(input.value);
  if (!input.value.trim()) return 'optional' in input.dataset ? 0 : NaN;
  const n = parseInput(input.value);
  return n >= limit(input, 'min') && n <= limit(input, 'max') ? n : NaN;
}

const labelOf = input => input.getAttribute('aria-label') || input.labels?.[0]?.querySelector('.calc-field__label')?.textContent || '';

/** Marks unusable fields and returns what is wrong with the first one. */
function problem(inputs) {
  let first = '';
  for (const input of inputs) {
    const bad = Number.isNaN(read(input));
    if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    if (bad && !first) first = T.range(labelOf(input), quantity(limit(input, 'min')), quantity(limit(input, 'max')));
  }
  return first;
}

/* ── Output ────────────────────────────────────────────── */

const setText = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
const out = (name, text, tone) => {
  const el = $(`[data-out="${name}"]`);
  setText(el, text);
  if (tone !== undefined) el.dataset.tone = tone > 0 ? 'up' : tone < 0 ? 'down' : '';
};
/** Says what is missing; results that would be wrong turn into a dash. */
function message(text, blank = !!text) {
  setText($('[data-message]'), text);
  form.classList.toggle('is-blank', blank);
  if (blank) $$('[data-out]').forEach(el => { setText(el, '–'); delete el.dataset.tone; });
}
const cell = (tag, text, className) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
};
const svg = (tag, attributes) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  return el;
};

/* ── Rows that can be added and removed ────────────────── */

function rows(name, { min }) {
  const list = $('[data-rows]');
  const all = () => [...list.querySelectorAll('[data-row]')];
  const renumber = () => all().forEach((row, i, every) => {
    const title = name(i + 1);
    row.setAttribute('aria-label', title);
    setText(row.querySelector('[data-row-title]'), title);
    const remove = row.querySelector('[data-remove]');
    remove.setAttribute('aria-label', T.remove(title));
    remove.disabled = every.length <= min;
  });
  $('[data-add]').addEventListener('click', () => {
    list.append($('template').content.cloneNode(true));
    renumber();
    all().at(-1).querySelector('input').focus();
    update();
  });
  list.addEventListener('click', event => {
    const row = event.target.closest('[data-remove]')?.closest('[data-row]');
    if (!row) return;
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    renumber();
    next?.querySelector('input').focus();
    update();
  });
  renumber();
  return () => all().map(row => Object.fromEntries([...row.querySelectorAll('[data-in]')].map(input => [input.dataset.in, input])));
}

/* ── The calculators ───────────────────────────────────── */

function average() {
  const buys = rows(T.buy, { min: 1 });
  return () => {
    const list = buys();
    // A row counts once shares and price are filled in; until then it only says so.
    const filled = list.map(row => !!(row.qty.value.trim() && row.price.value.trim()));
    const issue = problem(list.flatMap((row, i) => (filled[i] ? Object.values(row) : [])).concat(field('now'), field('target')));
    list.forEach((row, i) => { if (!filled[i]) Object.values(row).forEach(input => input.removeAttribute('aria-invalid')); });
    const result = averagePrice(list.filter((_, i) => filled[i]).map(row => ({ qty: read(row.qty), price: read(row.price), fee: read(row.fee) })));
    if (issue || !(result.qty > 0)) return message(issue || T.noBuys);
    const started = list.findIndex((row, i) => !filled[i] && (row.qty.value.trim() || row.price.value.trim()));
    message(started >= 0 ? T.skipped(started + 1) : '', false);

    const now = read(field('now')), target = read(field('target'));
    out('average', money(result.average));
    out('averageNet', money(result.averageNet));
    out('qty', quantity(result.qty));
    out('invested', money(result.invested));
    const gain = result.qty * now - result.invested;
    out('value', now > 0 ? money(result.qty * now) : '–');
    out('gain', now > 0 ? `${signed(gain)} (${gain > 0 ? '+' : ''}${fmtPercent(result.invested > 0 ? gain / result.invested * 100 : 0)})` : '–', now > 0 ? gain : 0);
    const shares = now > 0 && target > 0 ? sharesForAverage({ ...result, price: now, target }) : null;
    out('extra', !(now > 0 && target > 0) ? T.noExtra
      : shares !== null ? T.extra(money(target), money(now), quantity(shares), money(shares * now))
        : Math.abs(target - result.average) < 0.005 ? T.reached : T.unreachable(money(target), money(now), money(result.average)));
  };
}

function dividends() {
  const NET_PER_MONTH = [100, 250, 500, 1000], YIELDS = [3, 4, 5];
  return () => {
    const wanted = $('[name="mode"]:checked').value === 'need';
    $$('[data-mode]').forEach(el => { el.hidden = el.dataset.mode !== (wanted ? 'need' : 'have'); });
    const issue = problem([field(wanted ? 'net' : 'capital'), field('yield'), field('tax'), field('allowance')]);
    if (issue) return message(issue);
    const tax = { taxPct: read(field('tax')), allowance: read(field('allowance')), exemptPct: field('exempt') ? read(field('exempt')) : 0 };
    const yieldPct = read(field('yield'));
    const capital = wanted ? capitalForIncome({ net: read(field('net')) * 12, yieldPct, ...tax }) : read(field('capital'));
    if (capital === null) return message(T.noYield);
    message('');
    const income = dividendIncome({ capital, yieldPct, ...tax });
    out('need', money(capital, 0));
    out('month', money(income.net / 12));
    out('gross', money(income.gross));
    out('taxes', money(income.tax));
    out('year', money(income.net));
    out('grossMonth', money(income.gross / 12));
    document.querySelector('[data-table="capital"]').replaceChildren(...NET_PER_MONTH.map(net => {
      const row = document.createElement('tr');
      const head = cell('th', money(net, 0));
      head.scope = 'row';
      row.append(head, ...YIELDS.map(y => cell('td', money(capitalForIncome({ net: net * 12, yieldPct: y, ...tax }), 0))));
      return row;
    }));
  };
}

function advance() {
  const funds = rows(T.fund, { min: 1 });
  const VALUES = [10000, 25000, 50000, 100000, 250000];
  return () => {
    const list = funds();
    const filled = list.map(row => [row.qty, row.start, row.end].every(input => input.value.trim()));
    const numbers = row => Object.entries(row).filter(([name]) => name !== 'name').map(([, input]) => input);
    const issue = problem(list.flatMap((row, i) => (filled[i] ? numbers(row) : [])).concat(field('rate'), field('tax'), field('allowance')));
    list.forEach((row, i) => { if (!filled[i]) numbers(row).forEach(input => input.removeAttribute('aria-invalid')); });
    if (issue || !filled.includes(true)) return message(issue || T.noFunds);
    const started = list.findIndex((row, i) => !filled[i] && [row.qty, row.start, row.end].some(input => input.value.trim()));
    message(started >= 0 ? T.skippedFund(started + 1) : '', false);

    const ratePct = read(field('rate')), allowance = read(field('allowance')), taxRate = read(field('tax')) / 100;
    const taxOn = (taxable, free) => Math.max(0, taxable - free) * taxRate;
    const results = list.map((row, i) => filled[i] && advanceLumpSum({
      qty: read(row.qty), start: read(row.start), end: read(row.end), payout: read(row.payout), twelfths: read(row.bought), exemptPct: read(row.exempt), ratePct,
    }));
    const sum = key => results.reduce((all, result) => all + (result ? result[key] : 0), 0);
    const taxable = sum('taxable'), tax = taxOn(taxable, allowance);
    out('due', money(tax));
    out('total', money(sum('total')));
    out('taxable', money(taxable));
    out('covered', money(Math.min(taxable, allowance)));
    out('full', money(taxOn(taxable, 0)));
    out('advice', tax >= 0.005 ? T.due(money(tax), money(taxable)) : taxable >= 0.005 ? T.covered(money(Math.max(0, allowance - taxable))) : T.nothingDue);
    $('[data-table="funds"]').replaceChildren(...results.flatMap((result, i) => {
      if (!result) return [];
      const item = document.createElement('li'), head = cell('div', '', 'calc-plan__head');
      head.append(cell('span', list[i].name.value.trim() || T.fund(i + 1), 'calc-plan__name'), cell('strong', money(result.total)));
      const why = T.fundWhy[result.reason], due = T.fundTax(money(result.taxable));
      item.append(head, cell('span', !why ? due : result.reason === 'capped' ? `${why} ${due}` : why, 'calc-plan__shares'));
      return [item];
    }));
    document.querySelector('[data-table="values"]').replaceChildren(...VALUES.map(value => {
      const fund = advanceLumpSum({ qty: 1, start: value, end: value * 2, payout: 0, exemptPct: 30, ratePct });
      const row = document.createElement('tr'), head = cell('th', money(value, 0));
      head.scope = 'row';
      row.append(head, ...[fund.total, taxOn(fund.taxable, 0), taxOn(fund.taxable, allowance)].map(amount => cell('td', money(amount))));
      return row;
    }));
  };
}

function rebalancing() {
  const positions = rows(T.position, { min: 2 });
  const table = $('[data-table="plan"]');
  return () => {
    const list = positions(), sell = $('[name="mode"]:checked').value === 'sell';
    const issue = problem(list.flatMap(row => [row.value, row.share]).concat(field('money')));
    const targets = list.map(row => read(row.share)), values = list.map(row => read(row.value)), cash = read(field('money'));
    const sum = Math.round(targets.reduce((a, b) => a + b, 0) * 100) / 100, total = values.reduce((a, b) => a + b, 0) + cash;
    out('sum', Number.isNaN(sum) ? '–' : fmtPercent(sum, Number.isInteger(sum) ? 0 : 2));
    const wrong = issue || (sum !== 100 ? T.sum(fmtPercent(sum, Number.isInteger(sum) ? 0 : 2)) : total > 0 ? '' : T.noValues);
    setText($('[data-message]'), wrong);
    $('[data-result]').hidden = !!wrong;
    if (wrong) return;

    const trades = rebalance({ values, targets, money: cash, sell });
    const before = total - cash, missing = moneyWithoutSelling({ values, targets });
    out('title', sell ? T.trades : T.spread(money(cash)));
    const percent = value => fmtPercent(value, 1);
    table.replaceChildren(...list.map((row, i) => {
      const after = (values[i] + trades[i]) / total * 100;
      const item = document.createElement('li'), head = cell('div', '', 'calc-plan__head');
      const trade = Math.abs(trades[i]) < 0.005 ? T.noTrade : `${trades[i] > 0 ? T.buyWord : T.sellWord} ${money(Math.abs(trades[i]))}`;
      head.append(cell('span', row.name.value.trim() || T.position(i + 1), 'calc-plan__name'), cell('strong', trade));
      // The bar is the share afterwards, the tick the target.
      const bar = svg('svg', { class: 'calc-plan__bar', 'aria-hidden': 'true' });
      bar.append(svg('rect', { width: `${after.toFixed(2)}%`, height: '100%' }), svg('line', { x1: `${targets[i]}%`, x2: `${targets[i]}%`, y1: '0', y2: '100%' }));
      item.append(head, bar, cell('span', `${T.now} ${before > 0 ? percent(values[i] / before * 100) : '–'} · ${T.after} ${percent(after)} · ${T.target} ${percent(targets[i])}`, 'calc-plan__shares'));
      return item;
    }));
    out('without', sell || missing <= cash + 0.005 ? T.onTarget : Number.isFinite(missing) ? T.without(money(missing)) : T.never);
  };
}

function savings() {
  const W = 600, H = 220;
  const chart = $('[data-chart]'), plot = $('[data-plot]'), readout = $('[data-out="readout"]');
  const sliders = $$('[data-slider]');
  let points = [];
  const paint = slider => slider.style.setProperty('--pct', `${(slider.value - slider.min) / (slider.max - slider.min) * 100}%`);
  sliders.forEach(slider => slider.addEventListener('input', () => { field(slider.dataset.slider).value = fmtInput(slider.value); }));

  const x = year => year / (points.length - 1) * W;
  const line = (key, max) => points.map(p => `${x(p.year).toFixed(1)},${(H - p[key] / max * (H - 16) - 8).toFixed(1)}`).join(' ');
  const show = year => {
    const p = points[year], mark = plot.querySelector('.calc-chart__mark');
    mark.setAttribute('x1', x(year)); mark.setAttribute('x2', x(year));
    mark.classList.toggle('is-on', year < points.length - 1);
    setText(readout, T.at(T.year(year), money(p.wealth, 0), money(p.contributions, 0)));
  };
  plot.addEventListener('pointermove', event => {
    if (!points.length) return;
    const box = plot.getBoundingClientRect();
    show(Math.max(0, Math.min(points.length - 1, Math.round((event.clientX - box.left) / box.width * (points.length - 1)))));
  });
  plot.addEventListener('pointerleave', () => { if (points.length) show(points.length - 1); });

  return () => {
    sliders.forEach(slider => { const n = read(field(slider.dataset.slider)); if (!Number.isNaN(n)) slider.value = n; paint(slider); });
    const names = ['initial', 'monthly', 'growth', 'years', 'fees', 'inflation'];
    const years = read(field('years'));
    const issue = problem(names.map(field)) || (Number.isInteger(years) ? '' : T.range(labelOf(field('years')), 1, limit(field('years'), 'max')));
    chart.hidden = !!issue;
    if (issue) { points = []; return message(issue); }
    message('');
    const input = Object.fromEntries(names.map(name => [name, read(field(name))]));
    const plan = projectScenario({ ...input, dividendYield: 0, reinvest: true });
    points = plan.points;
    out('wealth', money(plan.finalWealth, 0));
    out('paid', money(plan.finalContributions, 0));
    out('gain', signed(Math.round(plan.finalWealth - plan.finalContributions)).replace(/[.,]00(?=\D*$)/, ''), plan.finalWealth - plan.finalContributions);
    out('real', money(plan.realWealth, 0));
    out('costs', money(plan.feesPaid, 0));

    const max = Math.max(...points.map(p => Math.max(p.wealth, p.contributions)), 1);
    out('max', money(max, 0)); out('half', money(max / 2, 0)); out('zero', money(0, 0));
    out('start', T.year(0)); out('end', T.year(years));
    plot.setAttribute('aria-label', T.chart(T.year(years), money(plan.finalWealth, 0), money(plan.finalContributions, 0)));
    plot.querySelector('.calc-chart__wealth').setAttribute('points', line('wealth', max));
    plot.querySelector('.calc-chart__paid').setAttribute('points', line('contributions', max));
    show(years);

    document.querySelector('[data-table="years"]').replaceChildren(...points.slice(1).map(p => {
      const row = document.createElement('tr'), head = cell('th', String(p.year));
      head.scope = 'row';
      row.append(head, ...[p.contributions, p.wealth, p.realWealth].map(value => cell('td', money(value, 0))));
      return row;
    }));
    document.querySelector('[data-table="returns"]').replaceChildren(...[10, 20, 30].map(period => {
      const row = document.createElement('tr'), head = cell('th', T.year(period));
      head.scope = 'row';
      const end = growth => projectScenario({ initial: 0, monthly: 100, growth, dividendYield: 0, years: period, reinvest: true }).finalWealth;
      row.append(head, cell('td', money(100 * 12 * period, 0)), ...[3, 5, 7].map(growth => cell('td', money(end(growth), 0))));
      return row;
    }));
  };
}

/* ── Start ─────────────────────────────────────────────── */

const calculate = { advance, average, dividends, rebalancing, savings }[form.dataset.calc]();
function update() {
  const sign = { EUR: '€', USD: '$', GBP: '£' }[currency()];
  document.querySelectorAll('[data-unit]').forEach(el => setText(el, sign));
  calculate();
}
form.addEventListener('input', update);
form.addEventListener('submit', event => event.preventDefault());
// Leaving a field shows how the entry was understood: "1.200" turns into 1200 in German.
form.addEventListener('focusout', event => {
  const input = event.target;
  if (!input.matches?.('input[data-in][inputmode]') || !input.value.trim()) return;
  const n = parseInput(input.value);
  if (!Number.isNaN(n) && input.value !== fmtInput(n)) input.value = fmtInput(n);
});
update();
