'use client';

import { useImperativeHandle, useRef } from 'react';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/components/gl/gl';
import styles from './Curtain.module.css';

/** Drip edge path in a 0..100 × 0..24 box; the curtain's leading edge. */
const DRIPS =
  'M0 0H100V6C97 6 96.5 9 96 12C95.4 16 92.8 16.5 92.4 12C92 8 90 6 86 6C82 6 81.4 8 81 10C80.5 13 78.2 13 77.8 10C77.4 7 75 6 70 6C66 6 64.6 8.5 64.2 13C63.6 21 59.8 21.5 59.3 13.5C59 9 57 6 52 6C47 6 45.8 7.6 45.4 9.6C45 12 42.6 12 42.2 9.6C41.8 7.4 39 6 33 6C29 6 27.6 8 27.2 11C26.6 16.5 23.4 16.8 22.9 11.2C22.6 8 20.5 6 16 6C11.5 6 10.6 7.7 10.2 9.8C9.8 12.2 7.4 12.2 7 9.8C6.6 7.6 4 6 0 6Z';

/**
 * Full-screen cover used between pages and by the first-visit preloader:
 * a sheet of strawberry cream that slides down with a dripping lower edge.
 */
export default function Curtain({ ref }) {
  const root = useRef(null);
  const sheet = useRef(null);

  useImperativeHandle(ref, () => ({
    cover() {
      const el = root.current;
      if (!el) return Promise.resolve();
      el.dataset.active = 'true';
      if (prefersReducedMotion()) {
        gsap.set(sheet.current, { yPercent: 0 });
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        gsap.fromTo(
          sheet.current,
          { yPercent: -112 },
          { yPercent: 0, duration: 0.75, ease: 'power3.inOut', onComplete: resolve },
        );
      });
    },
    reveal() {
      const el = root.current;
      if (!el) return Promise.resolve();
      return new Promise((resolve) => {
        gsap.to(sheet.current, {
          yPercent: 112,
          duration: prefersReducedMotion() ? 0 : 0.85,
          delay: 0.08,
          ease: 'power3.inOut',
          onComplete: () => {
            el.dataset.active = 'false';
            gsap.set(sheet.current, { yPercent: -112 });
            resolve();
          },
        });
      });
    },
  }));

  return (
    <div ref={root} className={styles.root} data-active="false" aria-hidden="true">
      <div ref={sheet} className={styles.sheet}>
        <span className={`${styles.word} display`}>mollo</span>
        <svg className={styles.edge} viewBox="0 0 100 24" preserveAspectRatio="none">
          <path d={DRIPS} />
        </svg>
        <svg className={styles.top} viewBox="0 0 100 24" preserveAspectRatio="none">
          <path d={DRIPS} />
        </svg>
      </div>
    </div>
  );
}
