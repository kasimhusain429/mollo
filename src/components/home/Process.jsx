'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import styles from './Process.module.css';

const ICONS = {
  milk: 'M15 4h10v5l4 6v19a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V15l4-6z M11 21h18',
  cook: 'M6 17h28v11a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z M3 17h34 M15 12c0-3 3-3 3-6 M23 12c0-3 3-3 3-6',
  rest: 'M27 27A12 12 0 1 1 17 6a10 10 0 0 0 10 21z M31 8v4 M29 10h4',
  churn: 'M9 12h22l-2.5 22h-17z M20 3v17 M14 20c0 4 12 4 12 0',
  scoop: 'M9 18a11 11 0 0 1 22 0 M9 18h22L20 37z M14 13c2-2 4-2 6 0',
};

// a real sequence, so the steps are numbered
const STEPS = [
  { icon: 'milk', title: 'Milk and cream', text: 'Whole milk and cream arrive each morning.', x: 140, y: 330 },
  { icon: 'cook', title: 'Cook the base', text: 'Warmed slowly with sugar, then cooled fast.', x: 380, y: 130 },
  { icon: 'rest', title: 'Rest overnight', text: 'Twelve hours cold so the flavour settles in.', x: 620, y: 330 },
  { icon: 'churn', title: 'Churn slowly', text: 'Small batches, ripples folded in by hand.', x: 860, y: 130 },
  { icon: 'scoop', title: 'Scoop to order', text: 'Served the same day, never pre-portioned.', x: 1100, y: 330 },
];

const PATH = 'M20 330 L140 330 C260 330 260 130 380 130 C500 130 500 330 620 330 C740 330 740 130 860 130 C980 130 980 330 1100 330 L1180 330';

/** The making of a scoop as a path that draws itself while you scroll, one stop at a time. */
export default function Process() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: '[data-track]', start: 'top 75%', end: 'bottom 45%', scrub: 0.6 },
        });
        tl.fromTo('[data-line]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0);
        gsap.utils.toArray('[data-step]').forEach((el, i) => {
          tl.fromTo(
            el,
            { autoAlpha: 0, scale: 0.6, y: 20 },
            { autoAlpha: 1, scale: 1, y: 0, duration: 0.12, ease: 'back.out(2)' },
            0.08 + (i / (STEPS.length - 1)) * 0.82,
          );
        });
      });
      mm.add('(max-width: 860px) and (prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: '[data-track]', start: 'top 78%', end: 'bottom 58%', scrub: 0.6 },
        });
        tl.fromTo('[data-mobile-line]', { scaleY: 0 }, { scaleY: 1, ease: 'none', duration: 1 }, 0);
        gsap.utils.toArray('[data-step]').forEach((el, i) => {
          tl.fromTo(
            el,
            { autoAlpha: 0, scale: 0.72, x: -14 },
            { autoAlpha: 1, scale: 1, x: 0, duration: 0.15, ease: 'back.out(1.8)' },
            (i / (STEPS.length - 1)) * 0.82,
          );
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.process} data-theme="dark" aria-labelledby="process-title">
      <div className={`wrap ${styles.head}`}>
        <h2 id="process-title" className={`${styles.title} display`}>
          From milk to scoop in a day and a night
        </h2>
      </div>

      <div className={`wrap ${styles.trackWrap}`}>
        <div className={styles.track} data-track>
          <svg className={styles.svg} viewBox="0 0 1200 460" preserveAspectRatio="none" aria-hidden="true">
            <path className={styles.ghost} d={PATH} />
            <path className={styles.line} d={PATH} pathLength="1" data-line />
          </svg>
          <svg className={styles.mobileSvg} viewBox="0 0 24 400" preserveAspectRatio="none" aria-hidden="true">
            <path className={styles.ghost} d="M12 0 L12 400" />
          </svg>
          <span className={styles.mobileLine} data-mobile-line aria-hidden="true" />
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className={styles.step}
                data-step
                data-up={s.y < 200}
                style={{ left: `${(s.x / 1200) * 100}%`, top: `${(s.y / 460) * 100}%` }}
              >
                <span className={styles.icon}>
                  <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                    <path d={ICONS[s.icon]} />
                  </svg>
                </span>
                <span className={styles.stepText}>
                  <span className={styles.num}>{i + 1}</span>
                  <strong>{s.title}</strong>
                  <span>{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <p className={`wrap ${styles.foot}`}>
        Every base is cooked on site and every flavour is churned in batches small enough to finish the same day. When a tray
        runs out, that&apos;s it until tomorrow.
      </p>
    </section>
  );
}
