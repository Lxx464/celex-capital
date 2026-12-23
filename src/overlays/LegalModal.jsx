import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { useState, useEffect } from 'react';

function renderLegalParagraphs(text) {
  if (!text) return null;
  const blocks = text.split('\n\n');
  return blocks.map((block, bIdx) => {
    const lines = block.split('\n');
    return (
      <p key={bIdx} className="legal-text" style={{ marginBottom: bIdx < blocks.length - 1 ? 'var(--s-3)' : 0 }}>
        {lines.map((line, lIdx) => {
          const parts = line.split(/(https?:\/\/[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g);
          return (
            <span key={lIdx}>
              {parts.map((part, pIdx) => {
                if (part.startsWith('http://') || part.startsWith('https://')) {
                  return (
                    <a
                      key={pIdx}
                      href={part}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="legal-link"
                    >
                      {part}
                    </a>
                  );
                }
                if (part.includes('@') && !part.startsWith('http')) {
                  return (
                    <a
                      key={pIdx}
                      href={`mailto:${part}`}
                      className="legal-link"
                    >
                      {part}
                    </a>
                  );
                }
                return part;
              })}
              {lIdx < lines.length - 1 && <br />}
            </span>
          );
        })}
      </p>
    );
  });
}

export default function LegalModal({ type, lang, onSwitchLang, onSelectType, onClose }) {
  const t = useLang();
  const [activeType, setActiveType] = useState(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (type) {
      setActiveType(type);
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 30);
      return () => clearTimeout(timer);
    } else {
      setIsOpen(false);
      const timer = setTimeout(() => {
        setActiveType(null);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [type]);

  if (!activeType) return null;

  const handleSelectTab = nextType => {
    if (onSelectType) onSelectType(nextType);
    else setActiveType(nextType);
  };

  const tabs = [
    { id: 'imprint', label: t('imprint') },
    { id: 'privacy', label: t('privacy_policy') },
    { id: 'terms', label: t('terms_of_service') },
  ];

  const content = {
    privacy: {
      title: t('privacy_policy'),
      sections: [
        { h: t('privacy_s1_h'), p: t('privacy_s1_p') },
        { h: t('privacy_s2_h'), p: t('privacy_s2_p') },
        { h: t('privacy_s3_h'), p: t('privacy_s3_p') },
        { h: t('privacy_s4_h'), p: t('privacy_s4_p') },
        { h: t('privacy_s5_h'), p: t('privacy_s5_p') },
        { h: t('privacy_s6_h'), p: t('privacy_s6_p') },
        { h: t('privacy_s7_h'), p: t('privacy_s7_p') },
        { h: t('privacy_s8_h'), p: t('privacy_s8_p') },
      ].filter(s => s.h && s.p),
    },
    terms: {
      title: t('terms_of_service'),
      sections: [
        { h: t('terms_h'),    p: t('terms_p') },
        { h: t('terms_s2_h'), p: t('terms_s2_p') },
        { h: t('terms_s3_h'), p: t('terms_s3_p') },
        { h: t('terms_s4_h'), p: t('terms_s4_p') },
        { h: t('terms_s5_h'), p: t('terms_s5_p') },
        { h: t('terms_s6_h'), p: t('terms_s6_p') },
      ].filter(s => s.h && s.p),
    },
    imprint: {
      title: t('imprint'),
      sections: [
        { h: t('imprint_s1_h'), p: t('imprint_s1_p') },
        { h: t('imprint_s2_h'), p: t('imprint_s2_p') },
        { h: t('imprint_s3_h'), p: t('imprint_s3_p') },
        { h: t('imprint_s4_h'), p: t('imprint_s4_p') },
        { h: t('imprint_s5_h'), p: t('imprint_s5_p') },
        { h: t('imprint_s6_h'), p: t('imprint_s6_p') },
        { h: t('imprint_s7_h'), p: t('imprint_s7_p') },
        { h: t('imprint_s8_h'), p: t('imprint_s8_p') },
      ].filter(s => s.h && s.p),
    },
  };

  const active = content[activeType] || content.privacy;

  return (
    <Dialog open={isOpen} onClose={onClose} title={active.title}>
      <div className="reader-style">
        <nav className="legal-tabs" role="tablist" aria-label={t('footer_col_legal')}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeType === tab.id}
              className={`legal-tab-btn ${activeType === tab.id ? 'legal-tab-btn--active' : ''}`}
              onClick={() => handleSelectTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        {/* A legal page has one address, so its language is a switch, not a link. */}
        <p className="legal-text legal-lang">
          <button type="button" className="legal-link" lang={lang === 'en' ? 'de' : 'en'} onClick={() => onSwitchLang?.(lang === 'en' ? 'de' : 'en')}>
            {lang === 'en' ? 'Auf Deutsch lesen' : 'Read in English'}
          </button>
        </p>
        {active.sections.map((s, i) => (
          <section key={i} className="legal-section">
            <h2 className="legal-heading">{s.h}</h2>
            {renderLegalParagraphs(s.p)}
            {i < active.sections.length - 1 && <div className="legal-hairline" />}
          </section>
        ))}
      </div>
    </Dialog>
  );
}
