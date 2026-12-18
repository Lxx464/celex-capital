import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useLang } from '../../context/LangCtx';
import { GITHUB_MARK_PATH, REPO_URL } from './githubMark';

function GitHubMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d={GITHUB_MARK_PATH} />
    </svg>
  );
}

/**
 * v129: the two claims a visitor can check right under the start buttons:
 * the code is open (link to the repository) and the data stays in the
 * browser. Short, so it fits one line on wide screens and two on phones.
 */
export default function ProofLine() {
  const t = useLang();
  return (
    <ul className="landing-proof" aria-label={t('proof_label')}>
      <li>
        <a className="landing-proof__link" href={REPO_URL} target="_blank" rel="noopener noreferrer">
          <GitHubMark />
          <span>{t('proof_oss')}<span className="landing-proof__more"> {t('proof_oss_where')}</span></span>
          <ArrowUpRight size={12} aria-hidden="true" />
          <span className="sr-only">{t('opens_new_tab')}</span>
        </a>
      </li>
      <li><ShieldCheck size={14} aria-hidden="true" /><span><span className="landing-proof__more">{t('proof_free')} </span>{t('proof_local')}</span></li>
    </ul>
  );
}
