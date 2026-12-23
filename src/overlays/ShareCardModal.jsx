import { useState, useRef, useEffect, useMemo, useContext } from 'react';
import { Copy, Check, Download, Share2 } from 'lucide-react';
import { Dialog } from '../ui/Overlay';
import { useLang, LangCtx } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { canCopyImage } from '../lib/clipboard';
import {
  SHARE_W, SHARE_H, buildShareData, drawShareImage, loadShareFonts, shareFileName,
} from '../lib/shareImage';

/**
 * "Share as image": the portfolio mix in percent, drawn in the browser.
 * No amounts, no portfolio names, nothing leaves the device.
 */
export default function ShareCardModal({ open, onClose }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const { holdings, isDemo } = usePortfolio();

  const [showPositions, setShowPositions] = useState(true);
  const [copied, setCopied] = useState(false);
  const [canShareFile, setCanShareFile] = useState(false);
  const canvasRef = useRef(null);

  const data = useMemo(() => buildShareData(holdings), [holdings]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    loadShareFonts().then(() => {
      const canvas = canvasRef.current;
      if (!alive || !canvas) return;
      canvas.width = SHARE_W;
      canvas.height = SHARE_H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const locale = lang === 'de' ? 'de-DE' : lang === 'zh' ? 'zh-CN' : 'en-US';
      drawShareImage(ctx, data, {
        title: t('share_img_heading'),
        classesHead: t('share_img_classes'),
        positionsHead: t('share_img_positions'),
        rest: t('share_img_rest', { n: data.restCount }),
        demo: t('share_img_demo'),
        footnote: t('share_img_footnote'),
        positionsCount: t('share_img_count', { n: data.count }),
        date: new Date().toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
        classNames: { asset_etf: t('asset_etf'), asset_stock: t('asset_stock'), asset_crypto: t('asset_crypto') },
      }, { lang, showPositions, isDemo });
      canvas.dataset.ready = 'true';
    });
    return () => { alive = false; };
  }, [open, data, showPositions, isDemo, lang, t]);

  useEffect(() => {
    if (!open || typeof navigator === 'undefined' || !navigator.canShare || typeof File === 'undefined') return;
    try {
      setCanShareFile(navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
    } catch { setCanShareFile(false); }
  }, [open]);

  const toBlob = () => new Promise(resolve => {
    const canvas = canvasRef.current;
    if (!canvas) return resolve(null);
    canvas.toBlob(resolve, 'image/png');
  });

  const copyToClipboard = async () => {
    try {
      const blob = await toBlob();
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.warn('Clipboard write failed', err);
    }
  };

  const downloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = shareFileName();
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const shareImage = async () => {
    try {
      const blob = await toBlob();
      if (!blob) return;
      await navigator.share({ files: [new File([blob], shareFileName(), { type: 'image/png' })] });
    } catch { /* cancelled */ }
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('share_card_title')}>
      <div className="share-img">
        {isDemo && <p className="share-img__demo">{t('share_img_demo_note')}</p>}
        <div className="share-img__frame">
          <canvas
            ref={canvasRef}
            className="share-img__canvas"
            role="img"
            aria-label={t('share_img_alt')}
            data-testid="share-image"
          />
        </div>

        <label className="share-img__opt">
          <input type="checkbox" checked={showPositions} onChange={e => setShowPositions(e.target.checked)} />
          {t('share_img_show_positions')}
        </label>
        <p className="share-img__note">{t('share_img_local_note')}</p>

        <div className="share-img__actions">
          {canShareFile && (
            <button type="button" className="cx-btn" onClick={shareImage}>
              <Share2 size={14} aria-hidden="true" />
              {t('share_card')}
            </button>
          )}
          {canCopyImage() && (
            <button type="button" className="cx-btn" onClick={copyToClipboard}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? t('share_card_copied') : t('share_card_copy')}
            </button>
          )}
          <button type="button" className="cx-btn cx-btn--primary" onClick={downloadImage}>
            <Download size={14} aria-hidden="true" />
            {t('share_card_download')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
