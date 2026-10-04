import { useEffect, useId, useState } from 'react';
const drafts = new Set();
let message = 'You have unsaved inputs. Leave this view anyway?';
export const setDraftMessage = value => { message = value; };
export const hasDrafts = () => drafts.size > 0;
export const clearDrafts = () => { drafts.clear(); window.dispatchEvent(new Event('celex-drafts-change')); };
export const confirmDraftLeave = () => !hasDrafts() || window.confirm(message);
export function useFormDraft(values) {
  const id = useId(), serialized = JSON.stringify(values);
  const [baseline, setBaseline] = useState(serialized);
  const dirty = serialized !== baseline;
  useEffect(() => {
    if (dirty) drafts.add(id); else drafts.delete(id);
    window.dispatchEvent(new Event('celex-drafts-change'));
    const unload = event => { if (!hasDrafts()) return; event.preventDefault(); event.returnValue = ''; };
    if (dirty) window.addEventListener('beforeunload', unload);
    return () => { drafts.delete(id); window.removeEventListener('beforeunload', unload); window.dispatchEvent(new Event('celex-drafts-change')); };
  }, [dirty, id]);
  return [dirty, next => setBaseline(next === undefined ? serialized : JSON.stringify(next))];
}
