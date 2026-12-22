import { useContext, useEffect } from 'react';
import { LangCtx } from '../context/LangCtx';
import { mkT } from '../lib/i18n';
import { LOCALES } from '../lib/displayData';

// Native validation and calendar controls, with the same messages in the
// selected UI language. Clear custom errors when the value is edited. Number
// fields (ui/NumberInput) set their own messages and are left alone.
const own = field => field?.dataset?.number !== undefined;

export default function InputGuidance() {
  const lang = useContext(LangCtx);
  useEffect(() => {
    const t = mkT(lang);
    const invalid = event => {
      const field = event.target;
      if (own(field)) return;
      if (!(field instanceof HTMLInputElement) && !(field instanceof HTMLSelectElement) && !(field instanceof HTMLTextAreaElement)) return;
      field.setCustomValidity('');
      const v = field.validity;
      if (v.valid) return;
      const number = value => new Intl.NumberFormat(LOCALES[lang] || LOCALES.en, { maximumFractionDigits: 10 }).format(Number(value));
      const message = v.valueMissing ? t('input_required') : field.type === 'date' ? t('input_date') : v.badInput ? t('input_number') : v.rangeUnderflow ? t('input_min', { value: number(field.min) }) : v.rangeOverflow ? t('input_max', { value: number(field.max) }) : v.stepMismatch ? t('input_step', { value: number(field.step) }) : t('input_invalid');
      field.setCustomValidity(message);
    };
    const clear = event => { if (!own(event.target)) event.target.setCustomValidity?.(''); };
    const fields = () => document.querySelectorAll('input,select,textarea').forEach(field => { if (!own(field)) field.setCustomValidity(''); });
    fields();
    document.addEventListener('invalid', invalid, true);
    document.addEventListener('input', clear, true);
    document.addEventListener('change', clear, true);
    return () => { document.removeEventListener('invalid', invalid, true); document.removeEventListener('input', clear, true); document.removeEventListener('change', clear, true); fields(); };
  }, [lang]);
  return <p id="input-help" className="sr-only">{mkT(lang)('input_help')}</p>;
}
