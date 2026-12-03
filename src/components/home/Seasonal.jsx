'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { seasonal, productById } from '@/data/menu';
import { defaultOptions, fromPrice } from '@/lib/pricing';
import { money } from '@/lib/format';
import { useCart } from '@/lib/cart';
import Render from '@/components/ui/Render';
import PairLink from '@/components/ui/PairLink';
import styles from './Seasonal.module.css';

/** A fig drawn in one line, repeated around the section like a botanical print. */
function FigLine({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 120 140" aria-hidden="true">
      <path pathLength="1" data-fig-line d="M60 18c4-8 10-12 18-12M60 18c-2-6-6-10-12-11M60 18c22 6 40 34 40 64 0 30-18 50-40 50S20 112 20 82c0-30 18-58 40-64z" />
      <path pathLength="1" data-fig-line d="M44 70c4 10 4 26 0 38M76 70c-4 10-4 26 0 38M60 60v60" opacity="0.55" />
    </svg>
  );
}

const FIGS = [
  { left: '6%', top: '14%', width: '9vw', rotate: '-18deg' },
  { left: '84%', top: '10%', width: '7vw', rotate: '14deg' },
  { left: '10%', top: '70%', width: '6vw', rotate: '10deg' },
  { left: '80%', top: '66%', width: '10vw', rotate: '-8deg' },
  { left: '46%', top: '4%', width: '4vw', rotate: '30deg' },
];

export default function Seasonal() {
  const root = useRef(null);
  const { add } = useCart();
  const product = productById[seasonal.productId];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const st = { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true };
        gsap.fromTo('[data-fig-scoop]', { yPercent: 30, rotate: -12, scale: 0.85 }, { yPercent: -20, rotate: 8, scale: 1.05, ease: 'none', scrollTrigger: st });
        gsap.utils.toArray('[data-fig]').forEach((el, i) => {
          gsap.fromTo(el, { yPercent: 40 + i * 10 }, { yPercent: -40 - i * 12, ease: 'none', scrollTrigger: st });
        });
        gsap.fromTo(
          '[data-fig-line]',
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', stagger: 0.2, scrollTrigger: { trigger: root.current, start: 'top 70%' } },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.seasonal} data-theme="dark" aria-labelledby="seasonal-title">
      {FIGS.map((f, i) => (
        <div key={i} className={styles.figWrap} data-fig style={{ left: f.left, top: f.top, width: f.width, rotate: f.rotate }}>
          <FigLine className={styles.fig} />
        </div>
      ))}

      <div className={`wrap ${styles.inner}`}>
        <p className={styles.window}>Seasonal, {seasonal.window.toLowerCase()}</p>
        <h2 id="seasonal-title" className={`${styles.title} condensed`}>
          {seasonal.name}
        </h2>
        <p className={styles.desc}>{seasonal.description}</p>
        <div className={styles.actions}>
          <button type="button" className="btn btn-light" onClick={() => add(product.id, defaultOptions(product), 1)}>
            Add a scoop, {money(fromPrice(product))}
          </button>
          <PairLink href={`/menu?item=${product.id}`} tone="light">
            Make it a cone
          </PairLink>
        </div>
        <div className={styles.scoop} data-fig-scoop>
          <Render src={seasonal.image} alt="A scoop of fig and honey mascarpone ice cream" sizes="(max-width: 720px) 70vw, 34vw" />
        </div>
      </div>
    </section>
  );
}
