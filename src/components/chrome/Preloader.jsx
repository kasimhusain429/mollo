'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';
import { markIntroDone } from '@/lib/intro';
import { prefersReducedMotion } from '@/components/gl/gl';
import styles from './Preloader.module.css';

const KEY = 'mollo-seen';

/** Runs before paint: skips the preloader for the rest of the session once seen. */
export const preloaderScript = `try{if(sessionStorage.getItem('${KEY}'))document.documentElement.dataset.seen='1'}catch(e){}`;

/**
 * First-visit intro: "slow · scoop · churned" settles in the middle of a berry
 * sheet, then the sheet lifts away with a dripping edge to reveal the hero.
 */
export default function Preloader() {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (document.documentElement.dataset.seen === '1' || !el) {
      markIntroDone();
      return undefined;
    }
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* private mode: show it every time, no harm */
    }

    const reduced = prefersReducedMotion();
    const minTime = new Promise((r) => setTimeout(r, reduced ? 200 : 1300));
    const fonts = document.fonts?.ready ?? Promise.resolve();
    const cap = new Promise((r) => setTimeout(r, 3200));

    const tl = gsap.timeline({ paused: true });
    if (!reduced) {
      tl.from(el.querySelector('[data-left]'), { xPercent: 40, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0)
        .from(el.querySelector('[data-right]'), { xPercent: -40, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.08)
        .from(
          el.querySelector('[data-scoop]'),
          { yPercent: -160, scaleY: 1.3, scaleX: 0.8, duration: 0.7, ease: 'power2.in' },
          0.1,
        )
        .to(el.querySelector('[data-scoop]'), { scaleY: 0.72, scaleX: 1.25, duration: 0.12, ease: 'power1.out' })
        .to(el.querySelector('[data-scoop]'), { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1, 0.35)' });
    }
    tl.play();

    let cancelled = false;
    Promise.race([Promise.all([minTime, fonts]), cap]).then(() => {
      if (cancelled) return;
      const out = gsap.timeline({
        onComplete: () => {
          el.dataset.done = 'true';
        },
      });
      out.to(el.querySelector('[data-row]'), { yPercent: -30, opacity: 0, duration: reduced ? 0 : 0.45, ease: 'power2.in' });
      out.to(el, { yPercent: -126, duration: reduced ? 0 : 1, ease: 'power3.inOut' }, reduced ? 0 : 0.2);
      // hero starts pouring while the sheet is still lifting
      out.call(markIntroDone, null, reduced ? 0 : 0.55);
    });

    return () => {
      cancelled = true;
      tl.kill();
    };
  }, []);

  return (
    <div ref={root} className={styles.root} aria-hidden="true">
      <div className={styles.row} data-row>
        <span className={`${styles.word} display`} data-left>
          slow
        </span>
        <span className={styles.scoop} data-scoop>
          {/* plain img: this must not wait on the image optimiser */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/renders/scoop-strawberry.webp" alt="" width="160" height="160" />
        </span>
        <span className={`${styles.word} display`} data-right>
          churned
        </span>
      </div>
      <svg className={styles.edge} viewBox="0 0 100 24" preserveAspectRatio="none">
        <path d="M0 0H100V6C97 6 96.5 9 96 12C95.4 16 92.8 16.5 92.4 12C92 8 90 6 86 6C82 6 81.4 8 81 10C80.5 13 78.2 13 77.8 10C77.4 7 75 6 70 6C66 6 64.6 8.5 64.2 13C63.6 21 59.8 21.5 59.3 13.5C59 9 57 6 52 6C47 6 45.8 7.6 45.4 9.6C45 12 42.6 12 42.2 9.6C41.8 7.4 39 6 33 6C29 6 27.6 8 27.2 11C26.6 16.5 23.4 16.8 22.9 11.2C22.6 8 20.5 6 16 6C11.5 6 10.6 7.7 10.2 9.8C9.8 12.2 7.4 12.2 7 9.8C6.6 7.6 4 6 0 6Z" />
      </svg>
    </div>
  );
}
