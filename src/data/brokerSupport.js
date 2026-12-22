import { BROKER_GUIDES } from './brokerGuides';

/**
 * What Celex can read per broker, derived from the existing guide data so the
 * finder and the guide drawer never disagree. Mirrors the implementation:
 *  - positions list (CSV/TXT/TSV): parsePortfolioCSV; the guide `status` says
 *    whether the export path is confirmed ('verified'), unconfirmed
 *    ('unverified') or whether the broker has no such export ('bookings' and
 *    'template').
 *  - purchase confirmation PDF: parsePortfolioPdf, one purchase per file,
 *    text PDFs only, always added to the existing portfolio. The guide copy
 *    names Trade Republic and Scalable Capital.
 *  - booking list: holdingsFromBookings works the positions out from all
 *    purchases and sales. READS_BOOKINGS holds the exports that were tried
 *    with public sample files. eToro and XTB write account statements without
 *    quantities (import_err_transactions); the others are not known.
 */
export const RECEIPT_PDF_BROKERS = new Set(['tr', 'scalable']);
const READS_BOOKINGS = new Set(['tr', 'scalable', 'zero', 'flatex', 'degiro', 'revolut', 'trading212']);
const NO_QUANTITIES = new Set(['etoro', 'xtb']);
const OTHER_BOOKINGS = new Set(['webull', 'etrade', 'lightyear', 'tiger']);
export const POPULAR_BROKERS = ['tr', 'scalable', 'smartbroker', 'comdirect', 'ing', 'dkb', 'consorsbank', 'ibkr', 'flatex', 'degiro'];

export function positionsState(guide) {
  if (guide.status === 'template' || guide.status === 'bookings') return 'no';
  if (guide.status === 'unverified') return 'unverified';
  return 'reads'; // 'verified' and the generic Celex formats
}

/** 'calc' = Celex works the positions out, false = the broker is not known for such a list. */
const bookingsState = ({ id }) => (READS_BOOKINGS.has(id) ? 'calc' : NO_QUANTITIES.has(id) ? 'no' : OTHER_BOOKINGS.has(id) && 'unverified');

export function supportFor(guide) {
  return {
    positions: positionsState(guide),
    receipt: RECEIPT_PDF_BROKERS.has(guide.id),
    bookings: bookingsState(guide),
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
