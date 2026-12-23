import { useRef, useState, useEffect } from 'react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { NumberField } from '../ui/NumberInput';
import { useFormDraft } from '../hooks/useFormDraft';

function EditForm({ holding, dirtyRef, onCancel, onDone, onSave }) {
  const t = useLang();
  const [name, setName] = useState(holding.name || '');
  const [qty, setQty] = useState(String(holding.qty ?? ''));
  const [buyPrice, setBuyPrice] = useState(String(holding.buyPrice ?? ''));
  const [saveError, setSaveError] = useState(false);
  // Also asks before the page is left or the browser goes back.
  const [dirty, settle] = useFormDraft([name, qty, buyPrice]);
  useEffect(() => { dirtyRef.current = dirty; return () => { dirtyRef.current = false; }; }, [dirty, dirtyRef]);

  const valid = Number(qty) > 0 && Number(buyPrice) >= 0;

  const handleSubmit = e => {
    e.preventDefault();
    if (!valid) return;
    const saved = onSave({
      name: name.trim() || holding.name,
      qty: Number(qty),
      buyPrice: Number(buyPrice),
    });
    if (saved === false) { setSaveError(true); return; }
    settle();
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} className="u-stack" style={{ gap: 'var(--s-4)' }}>
      <div>
        <label className="manual__label" htmlFor="edit-pos-name">{t('col_pos')}</label>
        <input
          id="edit-pos-name"
          className="cx-input"
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </div>

      <div className="u-row" style={{ gap: 'var(--s-3)' }}>
        <div style={{ flex: 1 }}>
          <label className="manual__label" htmlFor="edit-pos-qty">{t('col_qty')}</label>
          <NumberField
            id="edit-pos-qty"
            data-private
            className="cx-input"
            step="any"
            min="0"
            required
            value={qty}
            onValue={setQty}
          />
        </div>

        <div style={{ flex: 1 }}>
          <label className="manual__label" htmlFor="edit-pos-buy">{t('buy_price')} (€)</label>
          <NumberField
            id="edit-pos-buy"
            data-private
            className="cx-input"
            step="any"
            min="0"
            required
            value={buyPrice}
            onValue={setBuyPrice}
          />
        </div>
      </div>

      {saveError && <p role="alert">{t('journal_storage_error')}</p>}
      <div className="u-row" style={{ justifyContent: 'flex-end', gap: 'var(--s-2)', marginTop: 'var(--s-2)' }}>
        <button type="button" className="cx-btn" onClick={onCancel}>
          {t('cancel')}
        </button>
        <button type="submit" className="cx-btn cx-btn--primary" disabled={!valid}>
          {t('care_save')}
        </button>
      </div>
    </form>
  );
}

/** Closing with changes asks first, whichever way it is closed. */
export default function EditPositionModal({ open, holding, onClose, onSave }) {
  const t = useLang();
  const dirty = useRef(false);
  const cancel = () => { if (!dirty.current || window.confirm(t('unsaved_leave'))) onClose(); };
  return (
    <Dialog open={open} onClose={cancel} title={t('edit_position')}>
      {holding && <EditForm key={holding.isin || holding.wkn || holding.name} holding={holding} dirtyRef={dirty} onCancel={cancel} onDone={onClose} onSave={onSave} />}
    </Dialog>
  );
}
