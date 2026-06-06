import { useLang } from '../context/LangCtx';

export default function Copyright({ onOpenLegal }) {
  const t = useLang();
  const year = new Date().getFullYear();

  return (
    <footer className="pg-footer-new">
      <div className="shell pg-footer-new__inner">
        <div className="pg-footer-new__left">
          © {year} Celex Strategy. All rights reserved.
        </div>
        <div className="pg-footer-new__right">
          <a href="/docs" className="pg-footer-new__link" target="_blank" rel="noopener noreferrer">
            {t('docs')}
          </a>
          <button onClick={() => onOpenLegal?.('privacy')} className="pg-footer-new__link" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0, cursor: 'pointer' }}>
            {t('privacy_policy')}
          </button>
          <button onClick={() => onOpenLegal?.('terms')} className="pg-footer-new__link" style={{ background: 'none', border: 'none', font: 'inherit', padding: 0, cursor: 'pointer' }}>
            {t('terms_of_service')}
          </button>
        </div>
      </div>
    </footer>
  );
}
