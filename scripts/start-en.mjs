import { TRANSLATIONS } from '../src/data/translations.js';

/**
 * The English start page (/en) before the JavaScript: what crawlers without
 * a renderer and visitors without JavaScript see. Same facts as the German
 * fallback in index.html, in English; the app replaces it on first render.
 * scripts/seo-prerender.mjs swaps it in. The demo pages have their own text
 * (scripts/route-text.mjs).
 */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// The questions the page itself shows (components/FAQSection.jsx), then a few more.
const FAQ = [1, 2, 3, 4].map(i => `<div>\n<h3>${esc(TRANSLATIONS.en['faq_q' + i])}</h3>\n<p>${esc(TRANSLATIONS.en['faq_a' + i])}</p>\n</div>`).join('\n');

export const EN_NOSCRIPT = 'Note: current prices and the automatic CSV import need JavaScript. Portfolio data is stored in your browser.';

export const EN_FALLBACK = `<h1>Celex Strategy – Free Portfolio Tracker for Stocks, ETFs &amp; Dividends</h1>
<p>Your free, private portfolio tracker for stocks, ETFs, crypto and dividends. Manage your portfolio with prices updated every minute via Yahoo Finance, CSV import with broker guides and a template, detailed dividend analysis and asset allocation – no sign-up, your holdings stay in your browser.</p>
<nav aria-label="Sections">
  <a href="/en">Portfolio Tracker</a>
  <a href="/en/demo">Interactive demo</a>
  <a href="/en/demo/positionen">Positions</a>
  <a href="/en/demo/dividenden">Dividend tracker</a>
  <a href="/en/demo/allokation">Asset allocation</a>
  <a href="/en/demo/verlauf">Portfolio history</a>
  <a href="/en/demo/simulation">Savings plan calculator</a>
  <a href="/en/sample-portfolios/">Explore the sample portfolios</a>
  <a href="/en/calculators/">Calculators: average price, dividends, rebalancing, savings plan</a>
  <a href="/en/help/">All import guides</a>
  <a href="/en/help/import-trade-republic/">Import a Trade Republic portfolio</a>
  <a href="/en/help/import-scalable-capital/">Import a Scalable Capital portfolio</a>
  <a href="/en/help/import-comdirect/">Import a comdirect portfolio</a>
  <a href="/en/help/import-consorsbank/">Import a Consorsbank portfolio</a>
  <a href="/en/help/import-smartbroker-plus/">Import a Smartbroker+ portfolio</a>
  <a href="/en/help/import-interactive-brokers/">Import an Interactive Brokers portfolio</a>
  <a href="/en/help/import-portfolio-csv/">Import a portfolio from Excel</a>
  <a href="/en/help/trade-republic-csv-export/">Trade Republic CSV export</a>
  <a href="/en/portfolio-tracker-without-account/">Portfolio tracker without an account</a>
  <a href="/en/parqet-alternative/">Parqet alternative</a>
  <a href="/" hreflang="de" lang="de">Deutsch</a>
</nav>
<section class="fb-sec">
<h2>What the Celex portfolio tracker does</h2>
<ul class="fb-list">
<li><strong>Current prices:</strong> every minute via Yahoo Finance</li>
<li><strong>Dividend tracker:</strong> automatic yearly forecast &amp; cash flow</li>
<li><strong>Asset allocation:</strong> charts by asset class, sector &amp; region</li>
<li><strong>CSV import:</strong> direct import, unverified export paths or CSV template – marked per broker</li>
<li><strong>Performance history:</strong> total return, gain/loss and history</li>
<li><strong>Currency conversion:</strong> automatic EUR / USD switch</li>
<li><strong>No account:</strong> holdings stored in your browser</li>
<li><strong>Free for good:</strong> no subscription, no paywall, no ads</li>
</ul>
</section>
<section class="fb-sec">
<h2>Broker export guides</h2>
<p>The in-app guide explains how to export your holdings from these brokers or enter them with the CSV template:</p>
<p><strong>USA &amp; international:</strong> Robinhood, Fidelity, Charles Schwab, E*TRADE, Vanguard, Merrill Edge, Interactive Brokers, Webull, DEGIRO, Revolut, Trading 212, eToro, Lightyear, Saxo Bank, Tiger Brokers (老虎证券), Futu/Moomoo (富途牛牛)</p>
<p><strong>Germany &amp; DACH:</strong> Trade Republic, Scalable Capital, Smartbroker+, ING DiBa, Comdirect, Flatex, DKB, Consorsbank, finanzen.net zero</p>
</section>
<section class="fb-sec">
<h2>Frequently asked questions</h2>
${FAQ}
<div>
<h3>What is a portfolio tracker?</h3>
<p>A portfolio tracker keeps your stocks, ETFs, funds and dividends in one place. Celex Tracker shows current prices, total return, dividend income and asset allocation – free and without sign-up.</p>
</div>
<div>
<h3>Which brokers are supported for CSV import?</h3>
<p>The in-app guide covers 26 brokers. For Fidelity and Interactive Brokers the export path is confirmed (direct import). For brokers such as Schwab, DEGIRO, eToro or Saxo Bank, Celex reads the expected export format, but the path is not verified. Trade Republic, Scalable Capital, Revolut and Trading 212 only export bookings: Celex works out your holdings from them (tested with public sample files). Brokers without a readable export, such as Robinhood or Vanguard, are entered with the CSV template or manually.</p>
</div>
<div>
<h3>How does the dividend calculation work?</h3>
<p>Celex Tracker gets past and expected dividends from Yahoo Finance and works out your yearly and monthly dividend cash flow and your yield on cost.</p>
</div>
<div>
<h3>Does it work on a phone?</h3>
<p>Yes. Celex Tracker is a responsive PWA and runs on desktop, iPad, iPhone and Android without an app store install.</p>
</div>
</section>`;
