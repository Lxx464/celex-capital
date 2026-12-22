import { useState } from 'react';

/**
 * Number field for a value that is saved while typing. What is typed stays in
 * the field, even when it is not (yet) a valid value, such as an emptied
 * field; only valid numbers are passed on. Leaving the field shows the saved
 * value again.
 */
export default function NumberInput({ value, valid = Number.isFinite, onValue, ...props }) {
  const [draft, setDraft] = useState(null);
  return (
    <input
      {...props}
      type="number"
      value={draft ?? value}
      onChange={e => {
        const text = e.target.value;
        setDraft(text);
        if (text !== '' && valid(Number(text))) onValue(Number(text));
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
