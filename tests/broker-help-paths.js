// Standalone import guides (Vite inputs, sitemap, nginx): English under
// en/help/<slug>/, German under hilfe/<slug>/. Each pair is one guide.
export const HELP_PAIRS = [
  { en: '/en/help/import-trade-republic/', de: '/hilfe/trade-republic-depot-importieren/' },
  { en: '/en/help/import-scalable-capital/', de: '/hilfe/scalable-capital-depot-importieren/' },
  { en: '/en/help/import-comdirect/', de: '/hilfe/comdirect-depot-importieren/' },
  { en: '/en/help/import-consorsbank/', de: '/hilfe/consorsbank-depot-importieren/' },
  { en: '/en/help/import-smartbroker-plus/', de: '/hilfe/smartbroker-plus-depot-importieren/' },
  { en: '/en/help/import-interactive-brokers/', de: '/hilfe/interactive-brokers-depot-importieren/' },
  { en: '/en/help/import-portfolio-csv/', de: '/hilfe/portfolio-csv-import/' },
];

/** The pages that list all guides. */
export const HELP_HUB = { en: '/en/help/', de: '/hilfe/' };

// The calculators and the overview of the sample portfolios: rechner/,
// beispieldepots/ and their English twins, built the same way.
export const CALCULATORS = [
  { id: 'average', en: '/en/calculators/average-share-price/', de: '/rechner/durchschnittskurs-rechner/' },
  { id: 'dividends', en: '/en/calculators/dividend-income/', de: '/rechner/dividendenrechner/' },
  { id: 'rebalancing', en: '/en/calculators/portfolio-rebalancing/', de: '/rechner/rebalancing-rechner/' },
  { id: 'advance', en: '/en/calculators/vorabpauschale/', de: '/rechner/vorabpauschale-rechner/' },
  { id: 'savings', en: '/en/calculators/savings-plan/', de: '/rechner/etf-sparplanrechner/' },
];
export const CALCULATOR_HUB = { en: '/en/calculators/', de: '/rechner/' };
export const DEPOT_HUB = { en: '/en/sample-portfolios/', de: '/beispieldepots/' };
// Pages for one question each (v146), built like the guides.
export const TOPIC_PAIRS = [
  { en: '/en/help/trade-republic-csv-export/', de: '/hilfe/trade-republic-csv-export/' },
  { en: '/en/parqet-alternative/', de: '/parqet-alternative/' },
  { en: '/en/portfolio-tracker-without-account/', de: '/depot-tracker-ohne-anmeldung/' },
];
/** Every static page with a twin in the other language. */
export const STATIC_PAIRS = [HELP_HUB, ...HELP_PAIRS, CALCULATOR_HUB, ...CALCULATORS, DEPOT_HUB, ...TOPIC_PAIRS];

/** hreflang set of a pair; English is the default language of the guides. */
export const helpAlternates = ({ en, de }) => [['en', en], ['de', de], ['x-default', en]]
  .map(([lang, path]) => [lang, 'https://celexstrategy.com' + path]);
