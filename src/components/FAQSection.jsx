import { useState, useId } from 'react';
import { useLang } from '../context/LangCtx';
import { ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { SNAP } from '../lib/fm';

function FAQItem({ question, answer, index }) {
  const [open, setOpen] = useState(false);
  const uniqueId = useId().replace(/:/g, '');
  const triggerId = `faq-trig-${uniqueId}-${index}`;
  const panelId = `faq-panel-${uniqueId}-${index}`;

  return (
    <div className={`faq-item${open ? ' faq-item--open' : ''}`}>
      <h3 className="faq-heading">
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          className="faq-trigger"
          onClick={() => setOpen(o => !o)}
        >
          <span className="faq-question">{question}</span>
          <ChevronDown className="faq-chevron" size={16} strokeWidth={2.5} />
        </button>
      </h3>
      <motion.div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        className="faq-body"
        initial={false}
        animate={open ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
        transition={SNAP}
        inert={!open}
      >
        <p className="faq-answer">{answer}</p>
      </motion.div>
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
      <h2 className="faq-header">{t('faq_title')}</h2>
      <div className="faq-list">
        {items.map((item, i) => (
          <FAQItem key={i} index={i} question={item.q} answer={item.a} />
        ))}
      </div>
    </div>
  );
}
