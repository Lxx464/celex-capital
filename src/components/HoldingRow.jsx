import { Fragment } from 'react';
import { useLang } from '../context/LangCtx';
import { eur, safe } from '../lib/utils';
import { useFmt } from '../context/CurrencyCtx';

export default function HoldingRow({ h, totalValue, isExpanded, onToggle }) {
  const t = useLang();
  const fmt = useFmt();
  const weight = totalValue > 0 ? safe(h.value) / totalValue * 100 : 0;
  const up = safe(h.gainPct) >= 0;
  const qty = safe(h.qty);
  const qtyStr = qty % 1 === 0 ? String(qty) : qty.toFixed(4).replace(/\.?0+$/, '');
  return (
    <Fragment>
      <div className={`htbl-row${isExpanded ? ' htbl-row--exp' : ''}`} onClick={onToggle}>
        <div className="htbl-cell htbl-cell--name">
          <div className="htbl-name">{h.name || '—'}</div>
          {h.isin && <div className="htbl-isin">{h.isin}</div>}
        </div>
        <div className="htbl-cell"><span className="htbl-badge">{h.type || '—'}</span></div>
        <div className="htbl-cell r">{qtyStr}</div>
        <div className="htbl-cell r">{fmt(h.buyPrice)}</div>
        <div className="htbl-cell r">
          {fmt(h.price)}{h.isLive && <span className="htbl-live-dot">●</span>}
        </div>
        <div className="htbl-cell r htbl-val">{fmt(h.value)}</div>
        <div className={`htbl-cell r ${up ? 'up' : 'dn'}`}>
          <div>{(up ? '+' : '') + safe(h.gainPct).toFixed(2)}%</div>
          <div className="htbl-ret-eur">{(up ? '+' : '') + fmt(h.gainEur)}</div>
        </div>
        <div className="htbl-cell htbl-wt">
          <div className="htbl-wt-val">{weight.toFixed(1)}%</div>
          <div className="htbl-wt-bar"><div className="htbl-wt-fill" style={{ width: weight + '%' }} /></div>
        </div>
      </div>
      {isExpanded && (
        <div className="htbl-detail">
          <div className="htbl-detail__inner">
            <div className="h-detail__cell"><div className="h-detail__lbl">{t('qty')}</div><div className="h-detail__num">{qty}</div></div>
            <div className="h-detail__cell"><div className="h-detail__lbl">{t('invested')}</div><div className="h-detail__num">{fmt(h.buyCost)}</div></div>
            <div className="h-detail__cell"><div className="h-detail__lbl">{t('gain_loss')}</div><div className={`h-detail__num ${up ? 'up' : 'dn'}`}>{(up ? '+' : '') + fmt(h.gainEur)}</div></div>
            {h.liveSymbol && <div className="h-detail__cell"><div className="h-detail__lbl">{t('via_live')}</div><div className="h-detail__num">{h.liveSymbol} ({h.liveCurrency})</div></div>}
          </div>
        </div>
      )}
    </Fragment>
  );
}
