import { useContext, useMemo } from 'react';
import { LangCtx, useLang } from '../../context/LangCtx';
import { DEMO_HOLDINGS } from '../../data/demoData';

/**
 * Start-page device scene, built from separate layers so the scroll can
 * give it depth:
 *  1. Back: the empty desk (generated with Nano Banana 3 on Higgsfield).
 *  2. Front: the laptop, cut out of the same picture as its own layer.
 *  3. Screen: what the visitor brings and what Celex makes of it. First the
 *     raw broker export (the demo portfolio written as CSV), then a real
 *     screenshot of the demo overview. Never a generated interface; the
 *     caption says which parts are AI-made.
 * Motion is CSS only (scroll-driven, landing.css): the layers drift at
 * different speeds, the CSV gives way to Celex, and the screenshot pans
 * from the total value to the positions. Without support for scroll-driven
 * animation or with reduced motion the scene is a still picture of the
 * Celex screen. Images load lazily with fixed sizes, so nothing shifts.
 */
const SHOT_LANGS = ['de', 'en', 'zh'];
const PLATE_SIZES = '(max-width: 700px) 190vw, min(1180px, 90vw)';
const SHOT_SIZES = '(max-width: 700px) 76vw, min(480px, 36vw)';
const de = n => n.toFixed(2).replace('.', ',');

function Layer({ name, alt = '', className }) {
  return (
    <picture>
      <source type="image/avif" srcSet={`/landing/${name}-960.avif 960w, /landing/${name}-1600.avif 1600w`} sizes={PLATE_SIZES} />
      <img
        className={className}
        src={`/landing/${name}-1600.webp`}
        srcSet={`/landing/${name}-960.webp 960w, /landing/${name}-1600.webp 1600w`}
        sizes={PLATE_SIZES}
        width="1600"
        height="900"
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

export default function DeviceScene() {
  const t = useLang();
  const lang = useContext(LangCtx);
  const shot = `/landing/demo-chart-${SHOT_LANGS.includes(lang) ? lang : 'en'}`;
  const csv = useMemo(() => [
    'Bezeichnung;ISIN;Bestand;Einstandskurs;Kurs;Wert',
    ...DEMO_HOLDINGS.map(h => [h.name, h.isin, h.qty, de(h.buyPrice), de(h.price), de(h.value)].join(';')),
  ], []);

  return (
    <figure className="lp-scene">
      <div className="lp-scene__frame">
        <div className="lp-scene__stage">
          <Layer name="scene-table" className="lp-scene__layer lp-scene__layer--back" />
          <div className="lp-scene__device">
            <Layer name="scene-notebook" className="lp-scene__layer" />
            <div className="lp-scene__screen">
              <picture>
                <source type="image/avif" srcSet={`${shot}-720.avif 720w, ${shot}-1200.avif 1200w`} sizes={SHOT_SIZES} />
                <img
                  className="lp-scene__shot"
                  src={`${shot}-1200.webp`}
                  srcSet={`${shot}-720.webp 720w, ${shot}-1200.webp 1200w`}
                  sizes={SHOT_SIZES}
                  width="1200"
                  height="1417"
                  alt={t('scene_alt')}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <div className="lp-scene__csv" aria-hidden="true">
                <div className="lp-scene__sheet">
                  <span className="lp-scene__csv-file">depot_export.csv</span>
                  {csv.map((line, i) => <code key={i}>{line}</code>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="lp-scene__caption">{t('scene_caption')}</figcaption>
    </figure>
  );
}
