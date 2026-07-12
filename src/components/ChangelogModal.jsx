import { useLang, LangCtx } from '../context/LangCtx';
import { X } from 'lucide-react';
import { useState, useEffect, useContext } from 'react';
import { CHANGELOG } from '../lib/changelog';

export default function ChangelogModal({ open, onClose }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const [isOpen, setIsOpen] = useState(false);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      const timer = setTimeout(() => setIsOpen(true), 30);
      return () => clearTimeout(timer);
    } else {
      setIsOpen(false);
      const timer = setTimeout(() => setRendered(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open]);

  if (!rendered) return null;

  const activeLang = CHANGELOG.some(e => e.changes[lang]) ? lang : 'en';

  return (
    <div className={`legal-modal-overlay ${isOpen ? 'legal-modal-overlay--open' : ''}`} onClick={onClose}>
      <div className="legal-modal-container" onClick={e => e.stopPropagation()}>
        <div className="legal-modal-header">
          <button className="legal-modal-close" onClick={onClose}>
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>
        <div className="legal-modal-body reader-style">
          <h1 className="legal-title">{t('changelog')}</h1>
          <div className="legal-divider" />
          {CHANGELOG.map((entry, i) => (
            <section key={entry.version} className="legal-section">
              <h2 className="legal-heading">
                {entry.version}
                <span className="changelog-date">{entry.date}</span>
              </h2>
              <ul className="changelog-list">
                {(entry.changes[activeLang] || entry.changes.en).map((line, j) => (
                  <li key={j} className="legal-text">{line}</li>
                ))}
              </ul>
              {i < CHANGELOG.length - 1 && <div className="legal-hairline" />}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
