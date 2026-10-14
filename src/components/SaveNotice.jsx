import { useEffect, useState } from 'react';
import { useLang } from '../context/LangCtx';
import { AnimatePresence, motion } from 'motion/react';
import { TOAST } from '../lib/fm';
const LABELS = { transactions: 'transactions_title', 'cash.opening': 'cash_title', 'allocation.targets': 'targets_title', 'constituents': 'risk_title', 'savings.plans': 'savings_title', 'savings.goals': 'goals_title', 'history.customBenchmark': 'benchmark_custom', 'broker.profiles': 'mapping_title' };
export default function SaveNotice() {
  const t = useLang();
  const [result, setResult] = useState(null);
  useEffect(() => { const save = e => { if (LABELS[e.detail.key]) setResult(e.detail); }; window.addEventListener('celex-save-result', save); return () => window.removeEventListener('celex-save-result', save); }, []);
  useEffect(() => { if (!result || !result.persisted) return; const timer = setTimeout(() => setResult(null), 6000); return () => clearTimeout(timer); }, [result]);
  return <AnimatePresence>{result && <motion.p key={result.key} {...TOAST} className="save-notice workspace-note" role={result.persisted ? 'status' : 'alert'}>{t(result.persisted ? 'saved_persistent' : 'saved_session', { item: t(LABELS[result.key]) })}</motion.p>}</AnimatePresence>;
}
