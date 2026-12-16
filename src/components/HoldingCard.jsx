import { fmtPercent } from '../lib/numfmt';
import { useLang } from '../context/LangCtx';
import { safe } from '../lib/utils';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';
import { dirClass, signed, signedPct } from '../lib/portfolio';
import { ETF_DOMICILE } from '../lib/market';
import { ChevronDown } from 'lucide-react';
import QuoteBadge from './QuoteBadge';

export default function HoldingCard({ h, totalValue, isExpanded, onToggle, onEdit, onDelete }) {
  const t = useLang();
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const weight = totalValue > 0 ? safe(h.value) / totalValue * 100 : 0;
  const isEtf = h.type === 'ETF' || (h.isin && ETF_DOMICILE.has(h.isin.slice(0, 2).toUpperCase()));
  const typeLabel = isEtf ? 'ETF' : t('tag_stock');

  return (
    <div className={`h-card${isExpanded ? ' h-card--exp' : ''}`}>
      {/* Only the header row toggles. The detail below holds real buttons, so it must not sit inside a role="button". */}
      <div className="h-card__row" onClick={onToggle} role="button" tabIndex={0} aria-expanded={isExpanded} aria-label={t('pos_details_label', { name: h.name || '—' })} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); } }}>
        <div className="h-card__left">
          <div className="h-card__name">{h.name || '—'}</div>
          <div className="h-card__meta">
            <span className="h-card__badge">{typeLabel}</span>
            <QuoteBadge holding={h} />
            <span className="h-card__wt">{fmtPercent(weight, 1)}</span>
          </div>
        </div>
        <div className="h-card__right">
          <div className="h-card__val"><span data-private>{fmt(h.value)}</span></div>
          <div className={`h-card__gain ${dirClass(h.gainEur)}`}>
            <span className="h-card__eur" data-private>{signed(h.gainEur, fmt)}</span>
            <span className="h-card__pct">{signedPct(h.gainPct)}</span>
          </div>
        </div>
        <div className="h-card__chev">
          <span className="h-card__more">{t(isExpanded ? 'pos_details_less' : 'pos_details')}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </div>
      </div>
      <div className="h-card__track">
        <div className="h-card__fill" style={{ width: `${weight}%` }} />
      </div>
      {/* Collapsed: out of the tab order and the accessibility tree. */}
      <div className="h-detail" inert={!isExpanded}>
        <div className="h-detail__inner">
          <div className="h-detail__cell"><div className="h-detail__lbl">{t('qty')}</div><div className="h-detail__num"><span data-private>{safe(h.qty)}</span></div></div>
          <div className="h-detail__cell"><div className="h-detail__lbl">{t('buy_price')}</div><div className="h-detail__num"><span data-private>{fmt(h.buyPrice)}</span></div></div>
          <div className="h-detail__cell"><div className="h-detail__lbl">{h.isLive ? t('live_price_lbl') : t('csv_price_lbl')}</div><div className="h-detail__num"><span data-private>{fmt(h.price)}</span></div></div>
          <div className="h-detail__cell"><div className="h-detail__lbl">{t('invested')}</div><div className="h-detail__num"><span data-private>{fmt(h.buyCost)}</span></div></div>
          <div className="h-detail__cell"><div className="h-detail__lbl">{t('gain_loss')}</div><div className={`h-detail__num ${dirClass(h.gainEur)}`}><span data-private>{signed(h.gainEur, fmt)}</span></div></div>
          <div className="h-detail__cell"><div className="h-detail__lbl">ISIN</div><div className="h-detail__num h-detail__num--isin">{h.isin || '—'}</div></div>
          {h.liveSymbol && <div className="h-detail__src">{t('via_live')} {h.liveSymbol} ({h.liveCurrency})</div>}
          <div className="h-detail__src"><QuoteBadge holding={h} /></div>
          {(onEdit || onDelete) && (
            <div className="h-detail__actions u-row" style={{ gridColumn: '1 / -1', justifyContent: 'flex-end', gap: 'var(--s-2)', marginTop: 'var(--s-2)', paddingTop: 'var(--s-2)', borderTop: '1px solid var(--line-soft)' }}>
              {onEdit && (
                <button
                  type="button"
                  className="cx-btn cx-btn--ghost cx-btn--sm"
                  onClick={e => { e.stopPropagation(); onEdit(h); }}
                >
                  {t('edit_position')}
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="cx-btn cx-btn--danger cx-btn--sm"
                  onClick={e => { e.stopPropagation(); onDelete(h); }}
                >
                  {t('delete_position')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
