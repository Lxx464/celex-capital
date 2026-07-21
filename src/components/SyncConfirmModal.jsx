import { useLang } from '../context/LangCtx';

export default function SyncConfirmModal({ open, onConfirm, onDismiss }) {
  const t = useLang();
  if (!open) return null;
  return (
    <>
      <div className="sheet-backdrop sheet-backdrop--open" onClick={onDismiss} />
      <div className="cx-card cx-card--padded sync-confirm-card">
        <h3 className="sync-confirm-card__title">{t('sync_confirm_title')}</h3>
        <p className="s-hint">{t('sync_confirm_body')}</p>
        <div className="sync-confirm-card__actions">
          <button className="cx-btn cx-btn--secondary" onClick={onDismiss}>{t('sync_confirm_no')}</button>
          <button className="cx-btn cx-btn--primary" onClick={onConfirm}>{t('sync_confirm_yes')}</button>
        </div>
      </div>
    </>
  );
}
