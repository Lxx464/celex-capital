import { useContext } from 'react';
import { LangCtx, useLang } from '../../context/LangCtx';

/**
 * The sample portfolio beside the headline: value, gain, history, allocation
 * and dividends, drawn from the demo data with the app's own chart code and
 * colors, and arranged for this space so every figure stays readable. Phones
 * get their own, narrower arrangement. The picture has the page's own
 * background. Loaded eagerly with fixed sizes, so nothing shifts. The caption
 * says it is sample data. scripts/boot-hero.mjs holds the same markup.
 */
const SHOT_LANGS = ['de', 'en', 'zh'];
const PHONE = '(max-width: 559px)';
const SIZES = '600px';
const PHONE_SIZES = '92vw';

export default function HeroShot() {
  const t = useLang();
  const lang = useContext(LangCtx);
  const key = SHOT_LANGS.includes(lang) ? lang : 'en';
  const shot = `/landing/hero-chart-${key}`;
  const phone = `/landing/hero-chart-phone-${key}`;
  return (
    <figure className="lp-hero__shot" aria-label={t('hero_shot_label')}>
      <picture>
        <source media={PHONE} type="image/avif" srcSet={`${phone}-716.avif 716w, ${phone}-1074.avif 1074w`} sizes={PHONE_SIZES} width="358" height="430" />
        <source media={PHONE} type="image/webp" srcSet={`${phone}-716.webp 716w, ${phone}-1074.webp 1074w`} sizes={PHONE_SIZES} width="358" height="430" />
        <source type="image/avif" srcSet={`${shot}-724.avif 724w, ${shot}-1448.avif 1448w`} sizes={SIZES} />
        <img
          className="lp-hero__shot-img"
          src={`${shot}-1448.webp`}
          srcSet={`${shot}-724.webp 724w, ${shot}-1448.webp 1448w`}
          sizes={SIZES}
          width="724"
          height="640"
          alt={t('hero_shot_alt')}
          decoding="async"
        />
      </picture>
      <figcaption className="lp-hero__shot-note">{t('landing_sample')}</figcaption>
    </figure>
  );
}
