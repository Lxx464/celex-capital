import { useMemo } from 'react';
import { Download, Receipt } from 'lucide-react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { validTransactions } from '../lib/analysis';
import { downloadCSV } from '../lib/csv';
import EmptyState from '../ui/EmptyState';

const PAYOUTS = ['dividend', 'dividend_reinvested', 'dividend_retained'];

/** Payouts per calendar year: imported dividend transactions carry gross and
 *  withholding (fee column); manual journal entries only know the net amount. */
export function dividendRecords(transactions, events) {
  const fromTx = transactions.filter(r => r.type === 'dividend')
    .map(r => ({ date: r.date, isin: r.isin, gross: r.amount, withheld: r.fee, net: r.amount - r.fee, source: 'transactions' }));
  const fromJournal = events.filter(e => PAYOUTS.includes(e.type) && !String(e.id).startsWith('tx-'))
    .map(e => ({ date: e.date, isin: '', gross: e.amount, withheld: 0, net: e.amount, source: 'journal' }));
  return [...fromTx, ...fromJournal].sort((a, b) => a.date.localeCompare(b.date));
}

export function byYear(records) {
  const years = new Map();
  for (const r of records) {
    const y = r.date.slice(0, 4);
    const row = years.get(y) || { year: y, count: 0, gross: 0, withheld: 0, net: 0 };
    row.count += 1; row.gross += r.gross; row.withheld += r.withheld; row.net += r.net;
    years.set(y, row);
  }
  return [...years.values()].sort((a, b) => b.year.localeCompare(a.year));
}

export default function DividendTaxSummary() {
  const t = useLang(), fmt = useFmt();
  const { journal } = usePortfolio();
  const [transactions] = useWorkspaceState('transactions', [], validTransactions);
  const records = useMemo(() => dividendRecords(transactions, journal.events), [transactions, journal.events]);
  const years = useMemo(() => byYear(records), [records]);

  const exportCSV = () => downloadCSV(`Celex-Dividenden-Steuer-${new Date().toISOString().slice(0, 10)}.csv`, [
    [t('tax_year'), t('tax_count'), t('tax_gross') + ' (EUR)', t('tax_withheld') + ' (EUR)', t('tax_net') + ' (EUR)'],
    ...years.map(y => [y.year, String(y.count), y.gross, y.withheld, y.net]),
    [],
    [t('journal_date'), 'ISIN', t('tax_gross') + ' (EUR)', t('tax_withheld') + ' (EUR)', t('tax_net') + ' (EUR)', t('history_source')],
    ...records.map(r => [r.date, r.isin, r.gross, r.withheld, r.net, r.source]),
  ]);

  return (
    <section className="cx-panel" id="dividend-tax">
      <header className="cx-panel__head">
        <h2 className="cx-panel__title">{t('tax_title')}</h2>
        {!!years.length && (
          <Button variant="secondary" onPress={exportCSV}>
            <Download size={12} strokeWidth={2} aria-hidden="true" />{t('tax_export')}
          </Button>
        )}
      </header>
      <div className="cx-panel__body u-stack">
        <p className="workspace-note">{t('tax_hint')}</p>
        {years.length ? (
          <div className="u-scroll-x" role="region" aria-label={t('tax_title')} tabIndex={0}>
            <table className="cx-table">
              <thead><tr><th>{t('tax_year')}</th><th className="is-num num">{t('tax_count')}</th><th className="is-num num">{t('tax_gross')}</th><th className="is-num num">{t('tax_withheld')}</th><th className="is-num num">{t('tax_net')}</th></tr></thead>
              <tbody>
                {years.map(y => (
                  <tr key={y.year}>
                    <td>{y.year}</td>
                    <td className="is-num num">{y.count}</td>
                    <td className="is-num num" data-private>{fmt(y.gross)}</td>
                    <td className="is-num num" data-private>{fmt(y.withheld)}</td>
                    <td className="is-num num" data-private>{fmt(y.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState compact icon={Receipt} title={t('tax_empty')} hint={t('tax_empty_hint')} />
        )}
      </div>
    </section>
  );
}
