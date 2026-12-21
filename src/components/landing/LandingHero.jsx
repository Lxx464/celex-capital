import { ArrowDown, Play } from 'lucide-react';
import { Button } from '@heroui/react';
import { useLang } from '../../context/LangCtx';
import HeroShot from './HeroShot';
import ProofLine from './ProofLine';

/**
 * Start-page intro (v131): headline, the two ways in and a real screenshot
 * of the demo. No scroll stage and no 3D: the page scrolls on right away.
 * The layout is CSS only (container query), so the static copy in
 * scripts/boot-hero.mjs lands on the same pixels; change both together.
 */
export default function LandingHero({ onStart, onLoadDemo }) {
  const t = useLang();
  return (
    <section className="lp-hero" aria-labelledby="hero-title">
      <div className="lp-hero__stage">
        <div className="lp-hero__copy">
          <p className="lp-hero__eyebrow"><span className="lp-hero__dot" />{t('landing_eyebrow')}</p>
          <h1 id="hero-title" className="lp-hero__title">
            {t('hero_title')} <em>{t('hero_title_em')}</em>
          </h1>
          <p className="lp-hero__sub">{t('hero_sub')}</p>
          <div className="lp-hero__actions">
            <Button variant="primary" size="lg" onPress={() => onLoadDemo()}>
              <Play size={14} strokeWidth={2} />
              <span>{t('demo_load')}</span>
            </Button>
            <Button variant="secondary" size="lg" onPress={onStart}>
              <ArrowDown size={14} strokeWidth={2} />
              <span>{t('landing_start')}</span>
            </Button>
          </div>
          <ProofLine />
        </div>
        <HeroShot />
      </div>
    </section>
  );
}
