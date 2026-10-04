import { useState } from 'react';
import { useLang } from '../context/LangCtx';
import { useFmt } from '../context/CurrencyCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { explainChange } from '../lib/analysis';

export default function ChangeExplanation() {
  const t = useLang(), fmt = useFmt();
  const { journal } = usePortfolio();
  const [start, setStart] = useState(''), [end, setEnd] = useState('');
  const first = journal.snapshots.find(s => s.date === start) || journal.snapshots[0];
  const last = journal.snapshots.find(s => s.date === end) || journal.snapshots.at(-1);
  const result = first && last && first.date < last.date ? explainChange(first, last) : null;
  const net = first && last ? journal.events.filter(e => e.date > first.date && e.date <= last.date).reduce((s, e) => s + (e.type === 'deposit' ? e.amount : e.type === 'withdrawal' ? -e.amount : 0), 0) : 0;
  return <section className="cx-panel"><header className="cx-panel__head"><h2 className="cx-panel__title">{t('change_title')}</h2></header><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('change_hint')}</p>
    <div className="review-fields">{[['start', first, setStart], ['end', last, setEnd]].map(([key, value, setter]) => <label key={key}>{t('change_' + key)}<select className="cx-input" value={value?.date || ''} onChange={e => setter(e.target.value)}>{journal.snapshots.map(s => <option key={s.date} value={s.date}>{s.date}</option>)}</select></label>)}</div>
    {result ? <><dl className="analysis-stats">{['quantity', 'price', 'fx', 'combined', 'residual'].map(key => <div key={key}><dt>{t('change_' + key)}</dt><dd className="num" data-private>{fmt(result[key])}</dd></div>)}<div><dt>{t('change_flows')}</dt><dd className="num" data-private>{fmt(net)}</dd></div></dl><p className="u-ink-3">{t('change_flows_note')}</p></> : <p>{t('change_missing')}</p>}
  </div></section>;
}
