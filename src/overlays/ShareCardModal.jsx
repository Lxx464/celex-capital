import { useState, useRef, useEffect, useCallback } from 'react';
import { Copy, Check, Download, Share2 } from 'lucide-react';
import { Dialog } from '../ui/Overlay';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { useFmt } from '../context/CurrencyCtx';
import { safe } from '../lib/utils';
import { dirClass, signed, signedPct, weightOf } from '../lib/portfolio';

export default function ShareCardModal({ open, onClose }) {
  const t = useLang();
  const fmt = useFmt();
  const { isPrivacyMode } = usePrivacy();
  const { holdings, metrics } = usePortfolio();

  const [copied, setCopied] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(true);
  const canvasRef = useRef(null);

  const totalValue = metrics?.totalValue || 0;
  const gainEur = metrics?.totalGainEur || 0;
  const gainPct = metrics?.totalGainPct || 0;
  const dayGainEur = metrics?.dayGainEur || 0;
  const dayGainPct = metrics?.dayGainPct || 0;

  const topHoldings = (holdings || [])
    .slice()
    .sort((a, b) => safe(b.value) - safe(a.value))
    .slice(0, 5);

  const stockWeight = metrics?.stockPct ?? 0;
  const etfWeight = metrics?.etfPct ?? 0;
  const otherWeight = Math.max(0, 100 - (stockWeight + etfWeight));

  const drawCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = 800;
    const height = 520;
    const scale = 2; // Hi-DPI

    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.scale(scale, scale);

    // Background — Celex DS-v2 substrate
    ctx.fillStyle = '#0A0A09';
    ctx.fillRect(0, 0, width, height);

    // Subtle outer border
    ctx.strokeStyle = '#262524';
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 16, width - 32, height - 32);

    // Inner card surface
    ctx.fillStyle = '#0F0F0E';
    ctx.fillRect(17, 17, width - 34, height - 34);

    // Top Header: Branding + Date
    ctx.fillStyle = '#928D86';
    ctx.font = '11px "Martian Mono", monospace';
    ctx.letterSpacing = '0.08em';
    ctx.fillText('CELEX TERMINAL // PORTFOLIO REPORT', 36, 48);

    const dateStr = new Date().toLocaleDateString('de-DE', { year: 'numeric', month: '2-digit', day: '2-digit' });
    ctx.textAlign = 'right';
    ctx.fillText(dateStr, width - 36, 48);
    ctx.textAlign = 'left';

    // Divider line
    ctx.strokeStyle = '#1A1A18';
    ctx.beginPath();
    ctx.moveTo(36, 62);
    ctx.lineTo(width - 36, 62);
    ctx.stroke();

    // Hero Section: Return & Positions
    ctx.fillStyle = '#928D86';
    ctx.font = '11px "Martian Mono", monospace';
    ctx.fillText('GESAMTRENDITE', 36, 92);
    ctx.fillText('TAGESVERÄNDERUNG', 260, 92);
    ctx.fillText('POSITIONEN', 484, 92);

    // Gesamtrendite value
    ctx.fillStyle = gainPct >= 0 ? '#85EDA5' : '#F87171';
    ctx.font = 'bold 28px "Martian Mono", monospace';
    const gainStr = `${gainPct >= 0 ? '+' : ''}${gainPct.toFixed(2)} %`;
    ctx.fillText(gainStr, 36, 126);

    // Tagesveränderung value
    ctx.fillStyle = dayGainPct >= 0 ? '#85EDA5' : '#F87171';
    const dayStr = `${dayGainPct >= 0 ? '+' : ''}${dayGainPct.toFixed(2)} %`;
    ctx.fillText(dayStr, 260, 126);

    // Positionen count
    ctx.fillStyle = '#F9F5EF';
    ctx.fillText(String(holdings?.length || 0), 484, 126);

    // Optional Euro display
    if (!hideAmounts && !isPrivacyMode) {
      ctx.fillStyle = '#A9A49C';
      ctx.font = '13px "Martian Mono", monospace';
      ctx.fillText(`(${gainEur >= 0 ? '+' : ''}${fmt(gainEur)})`, 36, 148);
      ctx.fillText(`(${dayGainEur >= 0 ? '+' : ''}${fmt(dayGainEur)})`, 260, 148);
      ctx.fillText(fmt(totalValue), 484, 148);
    }

    // Divider
    ctx.beginPath();
    ctx.moveTo(36, 168);
    ctx.lineTo(width - 36, 168);
    ctx.stroke();

    // Asset Allocation Bar Section
    ctx.fillStyle = '#928D86';
    ctx.font = '11px "Martian Mono", monospace';
    ctx.fillText('ASSET-ALLOKATION', 36, 196);

    // Multi-segment allocation bar
    const barX = 36;
    const barY = 210;
    const barW = width - 72;
    const barH = 14;

    const stockW = (stockWeight / 100) * barW;
    const etfW = (etfWeight / 100) * barW;
    const otherW = Math.max(0, barW - stockW - etfW);

    ctx.fillStyle = '#7FB6E6'; // Sky
    ctx.fillRect(barX, barY, stockW, barH);
    ctx.fillStyle = '#FFCB57'; // Ochre
    ctx.fillRect(barX + stockW, barY, etfW, barH);
    if (otherW > 0) {
      ctx.fillStyle = '#928D86';
      ctx.fillRect(barX + stockW + etfW, barY, otherW, barH);
    }

    // Legend
    ctx.font = '11px "Martian Mono", monospace';
    ctx.fillStyle = '#7FB6E6';
    ctx.fillText(`■ Aktien ${stockWeight.toFixed(1)} %`, 36, 242);
    ctx.fillStyle = '#FFCB57';
    ctx.fillText(`■ ETFs ${etfWeight.toFixed(1)} %`, 180, 242);
    if (otherWeight > 0.1) {
      ctx.fillStyle = '#928D86';
      ctx.fillText(`■ Sonstiges ${otherWeight.toFixed(1)} %`, 300, 242);
    }

    // Divider
    ctx.strokeStyle = '#1A1A18';
    ctx.beginPath();
    ctx.moveTo(36, 260);
    ctx.lineTo(width - 36, 260);
    ctx.stroke();

    // Top Holdings Section
    ctx.fillStyle = '#928D86';
    ctx.font = '11px "Martian Mono", monospace';
    ctx.fillText('TOP POSITIONEN (GEWICHTUNG)', 36, 288);

    let rowY = 316;
    topHoldings.forEach(h => {
      const wt = weightOf(h, totalValue);
      ctx.fillStyle = '#F9F5EF';
      ctx.font = '13px "Instrument Sans", sans-serif';
      const name = h.name ? (h.name.length > 36 ? h.name.slice(0, 34) + '…' : h.name) : '—';
      ctx.fillText(name, 36, rowY);

      // Weight bar
      const maxRowBarW = 200;
      const rowBarW = Math.max(2, (wt / 100) * maxRowBarW);
      ctx.fillStyle = '#262524';
      ctx.fillRect(440, rowY - 11, maxRowBarW, 10);
      ctx.fillStyle = '#7FB6E6';
      ctx.fillRect(440, rowY - 11, rowBarW, 10);

      ctx.fillStyle = '#A9A49C';
      ctx.font = '12px "Martian Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${wt.toFixed(1)} %`, width - 36, rowY);
      ctx.textAlign = 'left';

      rowY += 28;
    });

    // Footer note
    ctx.fillStyle = '#5A564F';
    ctx.font = '10px "Martian Mono", monospace';
    ctx.fillText('100% lokal im Browser gespeichert · Keine Server-Verbindung · celexstrategy.com', 36, height - 28);
  }, [holdings, metrics, totalValue, gainEur, gainPct, dayGainEur, dayGainPct, stockWeight, etfWeight, otherWeight, topHoldings, hideAmounts, isPrivacyMode, fmt]);

  useEffect(() => {
    if (open) {
      setTimeout(drawCard, 50);
    }
  }, [open, drawCard]);

  const copyToClipboard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.toBlob(async blob => {
        if (!blob) return;
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      });
    } catch (err) {
      console.warn('Clipboard write failed', err);
    }
  };

  const downloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `celex-portfolio-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('share_card_title')}>
      <div className="u-stack" style={{ gap: 'var(--s-4)', alignItems: 'center' }}>
        <div style={{ overflowX: 'auto', maxWidth: '100%', borderRadius: 'var(--r-md)', border: '1px solid var(--line)' }}>
          <canvas ref={canvasRef} style={{ display: 'block' }} />
        </div>

        <div className="u-row" style={{ width: '100%', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--s-3)' }}>
          <label className="u-row" style={{ gap: 'var(--s-2)', cursor: 'pointer', fontSize: 'var(--text-xs)', color: 'var(--ink-2)' }}>
            <input
              type="checkbox"
              checked={hideAmounts}
              onChange={e => setHideAmounts(e.target.checked)}
            />
            {t('share_card_hide_amounts')}
          </label>

          <div className="u-row" style={{ gap: 'var(--s-2)' }}>
            <button type="button" className="cx-btn" onClick={copyToClipboard}>
              {copied ? <Check size={14} className="up" /> : <Copy size={14} />}
              {copied ? t('share_card_copied') : t('share_card_copy')}
            </button>
            <button type="button" className="cx-btn cx-btn--primary" onClick={downloadImage}>
              <Download size={14} />
              {t('share_card_download')}
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
