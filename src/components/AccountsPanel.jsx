import { useState } from 'react';
import { Button } from '@heroui/react';
import { usePortfolio } from '../context/PortfolioCtx';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { readWorkspace } from '../lib/workspace';
import { accountHoldings, cashBalance } from '../lib/accounts';
import { applyLivePrices } from '../lib/portfolio';

export default function AccountsPanel() {
  const t = useLang(), fmt = useFmt();
  const { accountsState, switchAccount, createAccount, isDemo, metrics, cashState, prices } = usePortfolio();
  const [name, setName] = useState(''), [error, setError] = useState(false);
  const totals = accountsState.accounts.map(a => {
    if (a.id === accountsState.active) {
      let securities = metrics.totalValue;
      if (isDemo) { try { securities = JSON.parse(localStorage.getItem('port_v2') || '[]')?.reduce((s, h) => s + h.value, 0) || 0; } catch { securities = 0; } }
      const opening = isDemo ? readWorkspace('personal', 'cash.opening', null) : cashState.opening;
      const transactions = isDemo ? readWorkspace('personal', 'transactions', []) : cashState.rows;
      return { ...a, securities, cash: cashBalance(opening, transactions), stamp: isDemo ? localStorage.getItem('port_synced') : t('account_displayed') };
    }
    // Same prices as the open account; without one the imported value stays.
    const holdings = applyLivePrices(accountHoldings(a), prices);
    const current = holdings.length > 0 && holdings.every(h => h.isLive && h.quoteQuality !== 'stale');
    const opening = JSON.parse(a.data['celex_workspace_v1:personal:cash.opening'] || 'null');
    const rows = JSON.parse(a.data['celex_workspace_v1:personal:transactions'] || '[]');
    return { ...a, securities: holdings.reduce((s, h) => s + h.value, 0), cash: cashBalance(opening, rows), stamp: current ? t('account_current') : a.data.port_synced || '—' };
  });
  const total = totals.reduce((s, a) => s + a.securities + (a.cash || 0), 0);
  const run = action => { try { action(); setError(false); } catch { setError(true); } };
  return <section className="cx-panel accounts-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('accounts_title')}</h2><span className="num" data-private>{fmt(total)}</span></header><div className="cx-panel__body u-stack"><label>{t('account_active')}<select className="cx-input" value={accountsState.active} onChange={e => run(() => switchAccount(e.target.value))}>{accountsState.accounts.map(a => <option key={a.id} value={a.id}>{a.name || t('account_default')}</option>)}</select></label><details><summary>{t('accounts_manage')}</summary><p className="u-ink-2">{t('accounts_hint')}</p><form className="review-fields" onSubmit={e => { e.preventDefault(); run(() => createAccount(name)); }}><label>{t('account_name')}<input className="cx-input" value={name} maxLength={80} required onChange={e => setName(e.target.value)} /></label><Button type="submit" variant="secondary" isDisabled={!name.trim() || accountsState.accounts.length >= 20}>{t('account_create')}</Button></form><div className="u-scroll-x"><table className="cx-table"><thead><tr><th>{t('account_name')}</th><th>{t('cash_securities')}</th><th>{t('cash_title')}</th><th>{t('account_basis')}</th></tr></thead><tbody>{totals.map(a => <tr key={a.id}><td>{a.name || t('account_default')}</td><td data-private>{fmt(a.securities)}</td><td data-private>{a.cash === null ? '—' : fmt(a.cash)}</td><td>{a.stamp}</td></tr>)}</tbody></table></div></details>{error && <p role="alert">{t('journal_storage_error')}</p>}</div></section>;
}
