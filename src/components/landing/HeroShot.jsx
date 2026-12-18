import { useContext } from 'react';
import { LangCtx, useLang } from '../../context/LangCtx';

/**
 * v129: a real screenshot of the demo overview right beside the headline, so
 * the first screen shows the product itself, not only a metaphor for it.
 * Same images as the device scene further down (public/landing), cropped to
 * the top of the overview (value, chart) by CSS. Loaded eagerly with fixed
 * sizes, so nothing shifts. The tag says it is sample data.
 */
const SHOT_LANGS = ['de', 'en', 'zh'];
const SIZES = '(max-width: 899px) 92vw, min(560px, 40vw)';

export default function HeroShot() {
  const t = useLang();
  const lang = useContext(LangCtx);
  const shot = `/landing/demo-overview-${SHOT_LANGS.includes(lang) ? lang : 'en'}`;
  return (
    <figure className="sculpture__shot" aria-label={t('hero_shot_label')}>
      <div className="sculpture__shot-frame">
        <picture>
          <source type="image/avif" srcSet={`${shot}-720.avif 720w, ${shot}-1200.avif 1200w`} sizes={SIZES} />
          <img
            className="sculpture__shot-img"
            src={`${shot}-1200.webp`}
            srcSet={`${shot}-720.webp 720w, ${shot}-1200.webp 1200w`}
            sizes={SIZES}
            width="1200"
            height="1417"
            alt={t('hero_shot_alt')}
            decoding="async"
          />
        </picture>
        <figcaption className="sculpture__shot-tag">{t('landing_sample')}</figcaption>
      </div>
    </figure>
  );
}
