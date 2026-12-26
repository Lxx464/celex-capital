import { useLang } from '../context/LangCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { usePortfolio } from '../context/PortfolioCtx';

const TOPICS = {
  overview: ['value', 'gain', 'quotes'], positions: ['value', 'gain', 'quotes'],
  history: ['recorded', 'flow'], allocation: ['weight'], dividends: ['expected'],
  simulation: ['assumptions'], news: ['news'],
};
const HISTORY_TOPICS = { journal: ['recorded', 'flow'], transactions: ['flow'], analysis: ['gain', 'flow'], planning: ['planning'], backup: ['backup'] };
const useHistoryView = () => useWorkspaceState('history.view', 'journal', value => ['journal', 'transactions', 'analysis', 'planning', 'backup'].includes(value))[0];

/** What the screen is for and what its terms mean. */
export function ScreenHelp({ screen }) {
  const t = useLang(), view = useHistoryView();
  const topics = [...(screen === 'history' ? HISTORY_TOPICS[view] : TOPICS[screen] || []), 'missing'];
  return <>
    <p className="workspace-note">{t(screen === 'history' ? 'ux_history_' + view : 'ux_' + screen)}</p>
    <details><summary>{t('ux_help')}</summary><dl className="screen-intro__terms">{topics.map(key => <div key={key}><dt>{t(key === 'news' ? 'nav_news' : 'ux_' + key)}</dt><dd>{t('ux_' + key + '_help')}</dd></div>)}</dl><p className="workspace-note">{t('input_help')}</p></details>
  </>;
}

/** Title and the screen's main action. On a phone the help follows the content (App), so the content starts at the top. */
export default function ScreenIntro({ screen, onImport, brief }) {
  const t = useLang();
  const { navigate, openWorkspace, isDemo } = usePortfolio();
  const [pending, setPending] = useState(null);
  useEffect(() => {
    if (!pending || pending.screen !== screen) return;
    const root = document.getElementById('workspace-main');
    const reveal = () => {
      const target = root?.querySelector(pending.selector);
      if (!target || target.closest('[hidden]') || target.disabled) return;
      observer.disconnect();
      for (let node = target.parentElement; node && node !== root; node = node.parentElement) if (node.tagName === 'DETAILS') node.open = true;
      target.scrollIntoView({ block: 'center' });
      target.focus({ preventScroll: true });
      if (pending.activate) target.click();
      setPending(null);
    };
    const observer = new MutationObserver(reveal);
    if (root) observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
    reveal();
    return () => observer.disconnect();
  }, [pending, screen]);
  const view = useHistoryView();
  const focus = (selector, activate = false) => setPending({ selector, activate, screen });
  const actions = {
    overview: ['next_positions', () => navigate('positions')],
    positions: ['next_import', onImport],
    allocation: ['next_targets', () => focus('.targets-form input')],
    simulation: ['next_simulation', () => focus('#simulation-controls input')],
    dividends: ['next_dividends', () => openWorkspace('journal', 'journal-panel')],
    news: ['next_news', () => focus('#news-refresh', true)],
  };
  const history = { journal: ['next_journal', () => openWorkspace('journal', 'journal-entry-tools')], transactions: ['next_transactions', () => focus('#transactions-upload', true)], analysis: ['next_quality', () => focus('#quality-panel')], planning: ['next_goal', () => focus('#goal-form input')], backup: ['next_backup', () => focus('#backup-panel button', true)] };
  const action = screen === 'history' ? history[view] : actions[screen];
  // One prominent button per view: in the demo that is the way to your own portfolio (DataBasis).
  return <header className="screen-intro">
    <div className="workspace-toolbar"><h1>{t('nav_' + screen)}</h1>{action?.[1] && <Button variant={isDemo ? 'secondary' : 'primary'} className="screen-intro__action" onPress={action[1]}>{t(action[0])}</Button>}</div>
    {!brief && <ScreenHelp screen={screen} />}
  </header>;
}
