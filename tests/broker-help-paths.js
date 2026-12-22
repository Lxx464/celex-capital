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

/** hreflang set of a pair; English is the default language of the guides. */
export const helpAlternates = ({ en, de }) => [['en', en], ['de', de], ['x-default', en]]
  .map(([lang, path]) => [lang, 'https://celexstrategy.com' + path]);
