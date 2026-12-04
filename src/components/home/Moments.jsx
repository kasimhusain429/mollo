'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { gsap, useGSAP } from '@/lib/gsap';
import { photos } from '@/data/photos';
import styles from './Moments.module.css';

const MOMENTS = [
  { photo: 'firstLick', title: 'First lick of the season', line: 'The day the coats come off and the queue reaches the corner.' },
  { photo: 'strawberrySundae', title: 'Two spoons, one sundae', line: 'Built at the counter for sharing. Nobody really shares.' },
  { photo: 'chocolateShake', title: 'The late-night shake run', line: 'Open until half past eleven on Fridays and Saturdays.' },
  { photo: 'berryCoupe', title: 'Sunday, slow and sticky', line: 'A coupe, a table by the window and nowhere else to be.' },
];

/** Full-bleed photo cards that stack: each new moment slides over the last, which sinks back. */
export default function Moments() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray('[data-moment]');
        cards.forEach((card, i) => {
          const next = cards[i + 1];
          if (!next) return;
          const st = { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true };
          gsap.to(card.querySelector('[data-inner]'), {
            scale: 0.9,
            rotate: i % 2 ? 1.5 : -1.5,
            ease: 'none',
            scrollTrigger: st,
          });
          gsap.to(card.querySelector('[data-scrim]'), {
            opacity: 0.48,
            ease: 'none',
            scrollTrigger: st,
          });
        });
        gsap.utils.toArray('[data-moment-img]').forEach((img) => {
          gsap.fromTo(
            img,
            { yPercent: -8, scale: 1.15 },
            { yPercent: 8, scale: 1.15, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.moments} aria-label="Moments at Mollo">
      {MOMENTS.map((m, i) => (
        <article key={m.photo} className={styles.card} data-moment style={{ '--i': i }}>
          <div className={styles.inner} data-inner>
            <div className={styles.img} data-moment-img>
              <Image src={photos[m.photo].src} alt={photos[m.photo].alt} fill sizes="(max-width: 1480px) 92vw, 1360px" />
            </div>
            <div className={styles.scrim} data-scrim aria-hidden="true" />
            <div className={styles.text}>
              <h3 className={`${styles.title} condensed`}>{m.title}</h3>
              <p>{m.line}</p>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
