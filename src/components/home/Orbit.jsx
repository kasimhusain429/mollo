'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { gsap, useGSAP } from '@/lib/gsap';
import { photos } from '@/data/photos';
import PairLink from '@/components/ui/PairLink';
import styles from './Orbit.module.css';

// x/y are % of the stage; d is parallax depth; r is a resting tilt
const SATELLITES = [
  { key: 'strawberryShake', x: 6, y: 10, w: 13, d: 1.2, r: -6 },
  { key: 'fudgeSundae', x: 80, y: 4, w: 12, d: 0.7, r: 5 },
  { key: 'sliceCake', x: 2, y: 58, w: 15, d: 0.9, r: 4 },
  { key: 'vanillaShake', x: 84, y: 52, w: 11, d: 1.4, r: -4 },
  { key: 'crunchCake', x: 22, y: 82, w: 10, d: 0.6, r: -8 },
  { key: 'scooping', x: 68, y: 84, w: 12, d: 1, r: 7 },
];

/**
 * Story stage: a large central photo with menu moments drifting around it on
 * faint concentric rings, the headline breaking above the centre.
 */
export default function Orbit() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const st = { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.8 };
        gsap.utils.toArray('[data-sat]').forEach((el) => {
          const d = Number(el.dataset.d);
          gsap.fromTo(el, { yPercent: 60 * d, rotate: -6 * d }, { yPercent: -60 * d, rotate: 6 * d, ease: 'none', scrollTrigger: st });
        });
        gsap.fromTo('[data-rings]', { rotate: -14 }, { rotate: 14, ease: 'none', scrollTrigger: st });
        gsap.fromTo(
          '[data-core]',
          { clipPath: 'inset(18% 22% 18% 22% round 200px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 28px)',
            ease: 'none',
            scrollTrigger: { trigger: '[data-core]', start: 'top 90%', end: 'center 55%', scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.orbit} data-theme="dark" aria-labelledby="orbit-title">
      <svg className={styles.rings} data-rings viewBox="0 0 1000 1000" aria-hidden="true">
        {[180, 280, 380, 480].map((r) => (
          <circle key={r} cx="500" cy="500" r={r} />
        ))}
        <path d="M500 20 C 760 120, 900 300, 880 520" />
      </svg>

      <div className={`wrap ${styles.head}`}>
        <h2 id="orbit-title" className={`${styles.title} display`}>
          More than a cone
        </h2>
        <PairLink href="/menu" tone="light">
          See the whole menu
        </PairLink>
        <p className={styles.lede}>
          Shakes thick enough for a spoon, sundaes built at the counter and slice cakes for the birthdays you plan ahead.
          The same morning batches, dressed up.
        </p>
      </div>

      <div className={styles.stage}>
        <div className={styles.core} data-core>
          <Image src={photos.parlour.src} alt={photos.parlour.alt} fill sizes="(max-width: 720px) 80vw, 34vw" />
        </div>
        {SATELLITES.map((s) => (
          <figure
            key={s.key}
            className={styles.sat}
            data-sat
            data-d={s.d}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, '--r': `${s.r}deg` }}
          >
            <Image src={photos[s.key].src} alt={photos[s.key].alt} fill sizes="16vw" />
          </figure>
        ))}
      </div>
    </section>
  );
}
