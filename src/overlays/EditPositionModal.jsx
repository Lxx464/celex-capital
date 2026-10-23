import { useState, useEffect } from 'react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';

export default function EditPositionModal({ open, holding, onClose, onSave }) {
  const t = useLang();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [buyPrice, setBuyPrice] = useState('');

  useEffect(() => {
    if (holding) {
      setName(holding.name || '');
      setQty(String(holding.qty ?? ''));
      setBuyPrice(String(holding.buyPrice ?? ''));
    }
  }, [holding]);

  if (!holding) return null;

  const valid = Number(qty) > 0 && Number(buyPrice) >= 0;

  const handleSubmit = e => {
    e.preventDefault();
    if (!valid) return;
    onSave({
      name: name.trim() || holding.name,
      qty: Number(qty),
      buyPrice: Number(buyPrice),
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('edit_position')}>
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
            <input
              id="edit-pos-qty"
              className="cx-input"
              type="number"
              step="any"
              min="0.0001"
              required
              value={qty}
              onChange={e => setQty(e.target.value)}
            />
          </div>

          <div style={{ flex: 1 }}>
            <label className="manual__label" htmlFor="edit-pos-buy">{t('buy_price')} (€)</label>
            <input
              id="edit-pos-buy"
              className="cx-input"
              type="number"
              step="any"
              min="0"
              required
              value={buyPrice}
              onChange={e => setBuyPrice(e.target.value)}
            />
          </div>
        </div>

        <div className="u-row" style={{ justifyContent: 'flex-end', gap: 'var(--s-2)', marginTop: 'var(--s-2)' }}>
          <button type="button" className="cx-btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="cx-btn cx-btn--primary" disabled={!valid}>
            {t('save')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
