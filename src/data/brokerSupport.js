import { BROKER_GUIDES } from './brokerGuides';

/**
 * What Celex can read per broker, derived from the existing guide data so the
 * finder and the guide drawer never disagree. Mirrors the implementation:
 *  - positions list (CSV/TXT/TSV): parsePortfolioCSV; the guide `status` says
 *    whether the export path is confirmed ('verified'), unconfirmed
 *    ('unverified') or whether the broker has no such export ('template').
 *  - purchase confirmation PDF: parsePortfolioPdf, one purchase per file,
 *    text PDFs only, always added to the existing portfolio. The guide copy
 *    names Trade Republic and Scalable Capital.
 *  - booking list: not a holdings file. handleImportFile answers with
 *    import_err_transactions and points to History → Transactions.
 */
export const RECEIPT_PDF_BROKERS = new Set(['tr', 'scalable']);
export const BOOKING_LIST_BROKERS = new Set(['scalable', 'tr', 'degiro', 'revolut', 'trading212', 'webull', 'etrade', 'etoro', 'lightyear', 'xtb', 'tiger']);
export const POPULAR_BROKERS = ['tr', 'scalable', 'smartbroker', 'comdirect', 'ing', 'dkb', 'consorsbank', 'ibkr', 'flatex', 'degiro'];

export function positionsState(guide) {
  if (guide.status === 'template') return 'no';
  if (guide.status === 'unverified') return 'unverified';
  return 'reads'; // 'verified' and the generic Celex formats
}

export function supportFor(guide) {
  return {
    positions: positionsState(guide),
    receipt: RECEIPT_PDF_BROKERS.has(guide.id),
    bookings: BOOKING_LIST_BROKERS.has(guide.id),
    template: !!guide.csvTemplate,
  };
}

const norm = s => (s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}+*]+/gu, ' ').trim();

/** Brokers matching a free-text query (name or id); empty query returns all. */
export function findBrokers(query, nameOf) {
  const q = norm(query);
  if (!q) return query?.trim() ? [] : BROKER_GUIDES;
  return BROKER_GUIDES.filter(g => norm(nameOf(g)).includes(q) || norm(g.id).includes(q));
}
