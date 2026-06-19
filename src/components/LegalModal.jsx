import { useLang } from '../context/LangCtx';
import { X } from 'lucide-react';

export default function LegalModal({ type, onClose }) {
  const t = useLang();
  if (!type) return null;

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
      ]
    },
    terms: {
      title: t('terms_of_service'),
      sections: [
        { h: t('terms_h'),    p: t('terms_p') },
        { h: t('terms_s2_h'), p: t('terms_s2_p') },
        { h: t('terms_s3_h'), p: t('terms_s3_p') },
        { h: t('terms_s4_h'), p: t('terms_s4_p') },
      ]
    },
    imprint: {
      title: t('imprint'),
      sections: [
        { h: t('imprint_s1_h'), p: t('imprint_s1_p') },
        { h: t('imprint_s2_h'), p: t('imprint_s2_p') },
        { h: t('imprint_s3_h'), p: t('imprint_s3_p') },
      ]
    }
  };

  const active = content[type] || content.privacy;

  return (
    <div className="legal-modal-overlay" onClick={onClose}>
      <div className="legal-modal-container" onClick={e => e.stopPropagation()}>
        <div className="legal-modal-header">
          <button className="legal-modal-close" onClick={onClose}>
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>
        <div className="legal-modal-body reader-style">
          <h1 className="legal-title">{active.title}</h1>
          <div className="legal-divider" />
          {active.sections.map((s, i) => (
            <section key={i} className="legal-section">
              <h2 className="legal-heading">{s.h}</h2>
              <p className="legal-text" style={{ whiteSpace: 'pre-wrap' }}>{s.p}</p>
              {i < active.sections.length - 1 && <div className="legal-hairline" />}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
