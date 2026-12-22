import { useLayoutEffect, useRef, useState } from 'react';
import { useLang } from '../context/LangCtx';
import { fmtInput, parseInput } from '../lib/numfmt';

const decimals = step => (String(step).split('.')[1] || '').length;

/** What is wrong with the typed text, as a translation key plus its value; null when nothing is. */
function problem(text, { required, min, max, step }) {
  if (!text.trim()) return required ? ['input_required'] : null;
  const n = parseInput(text);
  if (Number.isNaN(n)) return ['input_number'];
  if (min !== undefined && n < Number(min)) return ['input_min', min];
  if (max !== undefined && n > Number(max)) return ['input_max', max];
  if (step !== 'any') {
    const steps = (n - Number(min || 0)) / Number(step);
    if (Math.abs(steps - Math.round(steps)) > 1e-6) return ['input_step', step];
  }
  return null;
}

/**
 * A number field that reads numbers the way the UI language writes them:
 * "1.200" and "1.200,50" are twelve hundred in German. `type="number"` reads
 * "1.200" as 1.2 in every language, so this is a text field with the same
 * limits, messages and arrow keys.
 *
 * `value` is a number or a numeric string. `onValue` gets a numeric string
 * ("1200.5"), or '' while the field is empty or not a number. Leaving the
 * field shows how the entry was understood ("1.200" turns into "1200"); an
 * entry that is not a number stays to be corrected, unless `resetOnBlur`.
 */
export function NumberField({ value, onValue, min, max, step = 1, required, resetOnBlur, onBlur, onKeyDown, ...props }) {
  const t = useLang();
  const ref = useRef(null);
  const [draft, setDraft] = useState(null);
  // The typed text stays while the caller still holds what it was read as;
  // a reset or a value loaded from elsewhere replaces it.
  const held = draft && (draft.value === '' ? Number(value || 0) === 0 : value !== '' && Number(value) === Number(draft.value));
  const text = held ? draft.text : fmtInput(value);

  const issue = problem(text, { required, min, max, step });
  const message = issue ? t(issue[0], { value: fmtInput(issue[1]) }) : '';
  useLayoutEffect(() => { ref.current?.setCustomValidity(props.disabled ? '' : message); });

  const type = next => {
    const n = parseInput(next);
    const read = Number.isNaN(n) ? '' : String(n);
    setDraft({ text: next, value: read });
    onValue(read);
  };
  const nudge = direction => {
    const by = step === 'any' ? 1 : Number(step);
    const n = Number(((parseInput(text) || 0) + direction * by).toFixed(Math.max(decimals(by), decimals(parseInput(text) || 0))));
    type(fmtInput(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))));
  };
  const now = parseInput(text);
  return (
    <input
      {...props}
      ref={ref}
      type="text"
      // iOS offers no minus sign on its decimal keyboard.
      inputMode={Number(min) >= 0 ? 'decimal' : 'text'}
      autoComplete="off"
      data-number=""
      role="spinbutton"
      aria-valuenow={Number.isNaN(now) ? undefined : now}
      aria-valuemin={min}
      aria-valuemax={max}
      required={required}
      value={text}
      onChange={e => type(e.target.value)}
      onKeyDown={e => {
        onKeyDown?.(e);
        if (e.defaultPrevented || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        nudge(e.key === 'ArrowUp' ? 1 : -1);
      }}
      onBlur={e => { if (resetOnBlur || draft?.value !== '' || !draft.text.trim()) setDraft(null); onBlur?.(e); }}
    />
  );
}

/**
 * Number field for a value that is saved while typing. What is typed stays in
 * the field, even when it is not (yet) a valid value, such as an emptied
 * field; only valid numbers are passed on. Leaving the field shows the saved
 * value again.
 */
export default function NumberInput({ value, valid = Number.isFinite, onValue, ...props }) {
  const [draft, setDraft] = useState(null);
  return (
    <NumberField
      {...props}
      resetOnBlur
      value={draft ?? value}
      onValue={text => {
        setDraft(text);
        if (text !== '' && valid(Number(text))) onValue(Number(text));
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
