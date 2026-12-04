'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '@/lib/gsap';
import { photos } from '@/data/photos';
import styles from './Statement.module.css';

const ARC = ['threeCones', 'pinkCone', 'stripes', 'skyCone', 'goldenHour', 'tripleCone', 'streetCone'];

/**
 * A milk-white arc rises over the flavour stage, a two-sentence statement fills
 * in word by word, and a curved strip of photos turns past like a carousel.
 */
export default function Statement() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const cards = gsap.utils.toArray('[data-card]');
      const track = root.current.querySelector('[data-track]');

      // place each card on the inside of a cylinder according to its distance from centre
      const bend = () => {
        const w = window.innerWidth;
        const mid = w / 2;
        const mobile = w <= 720;
        cards.forEach((c) => {
          const r = c.getBoundingClientRect();
          const off = (r.left + r.width / 2 - mid) / mid; // -1 … 1 across the screen
          const k = gsap.utils.clamp(-1.6, 1.6, off);
          gsap.set(c, {
            rotateY: -k * (mobile ? 22 : 30),
            z: Math.abs(k) * (mobile ? 85 : 140),
            y: Math.abs(k) * (mobile ? -8 : -12),
          });
        });
      };

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // the milk dome swells as it rises over the flavour stage
        gsap.fromTo(
          '[data-dome]',
          { scaleX: 0.55, yPercent: 18 },
          {
            scaleX: 1,
            yPercent: 0,
            ease: 'none',
            scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'top 20%', scrub: true },
          },
        );

        // statement fills in word by word
        const split = SplitText.create('[data-statement]', { type: 'words' });
        gsap.fromTo(
          split.words,
          { opacity: 0.14 },
          {
            opacity: 1,
            stagger: 0.1,
            ease: 'none',
            scrollTrigger: { trigger: '[data-statement]', start: 'top 85%', end: 'bottom 45%', scrub: true },
          },
        );

        // the strip slides along as you scroll, sweeping every card through the cylinder
        const slide = gsap.fromTo(
          track,
          { x: () => window.innerWidth * 0.08 },
          {
            x: () => -Math.max(0, track.scrollWidth - window.innerWidth * 0.92),
            ease: 'none',
            onUpdate: bend,
            scrollTrigger: { trigger: '[data-arc]', start: 'top 85%', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
          },
        );
        bend();
        ScrollTrigger.addEventListener('refresh', bend);
        return () => {
          split.revert();
          slide.kill();
          ScrollTrigger.removeEventListener('refresh', bend);
        };
      });

      mm.add('(prefers-reduced-motion: reduce)', bend);
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.statement} aria-labelledby="statement-title">
      <div className={styles.dome} data-dome aria-hidden="true" />
      <div className="wrap">
        <h2 id="statement-title" className={`${styles.title} condensed`} data-statement>
          <span>Ice cream isn&apos;t the dessert you save for later.</span>{' '}
          <span className={styles.second}>It&apos;s the best ten minutes of an ordinary afternoon.</span>
        </h2>
      </div>

      <div className={styles.arc} data-arc>
        <ul role="list" className={styles.track} data-track>
          {ARC.map((key) => (
            <li key={key} className={styles.card} data-card>
              <Image src={photos[key].src} alt={photos[key].alt} fill sizes="(max-width: 720px) 60vw, 26vw" />
            </li>
          ))}
        </ul>
      </div>

      <p className={styles.caption}>
        Nobody needs a reason for a scoop. You come by after school, after work, after the film, or just because the sun came
        out.
      </p>
    </section>
  );
}
