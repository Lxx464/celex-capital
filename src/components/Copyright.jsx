import { useLang } from '../context/LangCtx';

export default function Copyright({ onOpenLegal, onOpenFeedback, onOpenChangelog }) {
  const t = useLang();
  const year = new Date().getFullYear();

  return (
    <footer className="pg-footer-new">
      <div className="shell pg-footer-new__inner">
        <div className="pg-footer-new__left">
          © {year} Celex Strategy. All rights reserved.
        </div>
        <div className="pg-footer-new__right">
          <a
            href="https://x.com/celexstrategy"
            className="pg-footer-new__link pg-footer-new__social"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow Celex Strategy on X"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" />
            </svg>
          </a>
          <a href="/docs" className="pg-footer-new__link" target="_blank" rel="noopener noreferrer">
            {t('docs')}
          </a>
          <button onClick={onOpenFeedback} className="pg-footer-new__link" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0, cursor: 'pointer' }}>
            {t('feedback')}
          </button>
          <button onClick={onOpenChangelog} className="pg-footer-new__link" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0, cursor: 'pointer' }}>
            {t('changelog')}
          </button>
          <button onClick={() => onOpenLegal?.('privacy')} className="pg-footer-new__link" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0, cursor: 'pointer' }}>
            {t('privacy_policy')}
          </button>
          <button onClick={() => onOpenLegal?.('terms')} className="pg-footer-new__link" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0, cursor: 'pointer' }}>
            {t('terms_of_service')}
          </button>
          <button onClick={() => onOpenLegal?.('imprint')} className="pg-footer-new__link" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0, cursor: 'pointer' }}>
            {t('imprint')}
          </button>
        </div>
      </div>
    </footer>
  );
}
