'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { gsap, useGSAP } from '@/lib/gsap';
import { photos } from '@/data/photos';
import styles from './Kitchen.module.css';

const STACK = [
  { key: 'counterPans', r: -7, x: -18 },
  { key: 'rippleTray', r: 6, x: 16 },
  { key: 'scooping', r: -2, x: 0 },
];

/** The kitchen story: two short columns either side of a stack of photos that fans open. */
export default function Kitchen() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: '[data-stack]', start: 'top 85%', end: 'bottom 35%', scrub: 0.8 },
        });
        gsap.utils.toArray('[data-photo]').forEach((el, i) => {
          tl.fromTo(
            el,
            { rotate: 0, xPercent: 0, yPercent: 30 - i * 6 },
            { rotate: Number(el.dataset.r), xPercent: Number(el.dataset.x), yPercent: -i * 6, ease: 'none' },
            0,
          );
        });
        gsap.fromTo('[data-giant]', { yPercent: 20 }, { yPercent: -20, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="kitchen" className={styles.kitchen} aria-labelledby="kitchen-title">
      <span className={`${styles.giant} display`} data-giant aria-hidden="true">
        m
      </span>
      <h2 id="kitchen-title" className={`${styles.title} display`}>
        Our kitchen
      </h2>
      <div className={styles.grid}>
        <p className={styles.col}>
          Mollo started with one churn and a stubborn idea: ice cream should taste of the thing it is named after, and it
          should never sit in a freezer long enough to forget it.
        </p>
        <div className={styles.stack} data-stack>
          {STACK.map((s) => (
            <figure key={s.key} className={styles.photo} data-photo data-r={s.r} data-x={s.x}>
              <Image src={photos[s.key].src} alt={photos[s.key].alt} fill sizes="(max-width: 860px) 80vw, 30vw" />
            </figure>
          ))}
        </div>
        <p className={styles.col}>
          We still work in small trays. Bases are cooked here, fruit is roasted here, and when a flavour sells out it comes
          back tomorrow, not from a tub out the back.
        </p>
      </div>
    </section>
  );
}
