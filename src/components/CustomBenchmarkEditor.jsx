import { fmtPercent } from '../lib/numfmt';
import { useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { BENCHMARK_ASSETS, validBenchmark } from '../lib/customBenchmark';
import { NumberField } from '../ui/NumberInput';

export default function CustomBenchmarkEditor() {
  const t = useLang();
  const [weights, setWeights, error] = useWorkspaceState('history.customBenchmark', null, v => v === null || validBenchmark(v));
  const [, setSelected] = useWorkspaceState('history.benchmark', 'none', v => ['none', '^GSPC', 'URTH', 'custom'].includes(v));
  const [draft, setDraft] = useState(weights || { 'EUNL.DE': 60, 'CSPX.AS': 30, 'EUNK.DE': 10 });
  return <details className="cx-panel benchmark-editor"><summary className="cx-panel__head">{t('benchmark_title')}</summary><div className="cx-panel__body u-stack"><p className="u-ink-2">{t('benchmark_hint')}</p><div className="review-fields">{BENCHMARK_ASSETS.map(a => <label key={a.symbol}>{a.label} (%)<NumberField aria-describedby="input-help" className="cx-input" min="0" max="100" step="0.1" value={draft[a.symbol]} onValue={value => setDraft(old => ({ ...old, [a.symbol]: Number(value) }))} /></label>)}</div><p>{t('targets_sum')}: {fmtPercent(BENCHMARK_ASSETS.reduce((s, a) => s + draft[a.symbol], 0), 1)}</p><div className="workspace-toolbar"><Button variant="secondary" isDisabled={!validBenchmark(draft)} onPress={() => { setWeights(draft); setSelected('custom'); }}>{t('benchmark_save')}</Button><Button variant="ghost" onPress={() => { setWeights(null); setSelected('none'); }}>{t('benchmark_reset')}</Button></div>{error && <p role="alert">{t('journal_storage_error')}</p>}</div></details>;
}
