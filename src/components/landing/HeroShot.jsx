import { useContext } from 'react';
import { LangCtx, useLang } from '../../context/LangCtx';

/**
 * A real screenshot of the overview with the sample portfolio beside the headline: only the value
 * card and the history chart, so the figures stay readable at this size. The
 * picture has the page's own background, so the two cards sit on the page
 * without a second frame around them. Loaded eagerly with fixed sizes, so
 * nothing shifts. The caption says it is sample data.
 */
const SHOT_LANGS = ['de', 'en', 'zh'];
const SIZES = '(max-width: 639px) 92vw, 600px';

export default function HeroShot() {
  const t = useLang();
  const lang = useContext(LangCtx);
  const shot = `/landing/hero-portfolio-${SHOT_LANGS.includes(lang) ? lang : 'en'}`;
  return (
    <figure className="lp-hero__shot" aria-label={t('hero_shot_label')}>
      <picture>
        <source type="image/avif" srcSet={`${shot}-724.avif 724w, ${shot}-1448.avif 1448w`} sizes={SIZES} />
        <img
          className="lp-hero__shot-img"
          src={`${shot}-1448.webp`}
          srcSet={`${shot}-724.webp 724w, ${shot}-1448.webp 1448w`}
          sizes={SIZES}
          width="724"
          height="678"
          alt={t('hero_shot_alt')}
          decoding="async"
        />
      </picture>
      <figcaption className="lp-hero__shot-note">{t('landing_sample')}</figcaption>
    </figure>
  );
}
