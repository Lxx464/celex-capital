import { useState } from 'react';
import { useLang } from '../context/LangCtx';
import { ChevronDown } from 'lucide-react';

function FAQItem({ question, answer }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`faq-item${open ? ' faq-item--open' : ''}`} onClick={() => setOpen(o => !o)}>
      <div className="faq-trigger">
        <span className="faq-question">{question}</span>
        <ChevronDown className="faq-chevron" size={16} strokeWidth={2.5} />
      </div>
      <div className="faq-body">
        <div className="faq-body__inner">
          <p className="faq-answer">{answer}</p>
        </div>
      </div>
    </div>
  );
}

export default function FAQSection() {
  const t = useLang();
  const items = [
    { q: t('faq_q1'), a: t('faq_a1') },
    { q: t('faq_q2'), a: t('faq_a2') },
    { q: t('faq_q3'), a: t('faq_a3') },
    { q: t('faq_q4'), a: t('faq_a4') },
  ];
  return (
    <div className="faq-section">
      <div className="faq-header">{t('faq_title')}</div>
      <div className="faq-list">
        {items.map((item, i) => (
          <FAQItem key={i} question={item.q} answer={item.a} />
        ))}
      </div>
    </div>
  );
}
