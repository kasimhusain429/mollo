'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { useFieldZone } from '@/lib/useFieldZone';
import Render from '@/components/ui/Render';
import styles from './Why.module.css';

const SUNNY = ['#FF9E6B', '#FFE3A3', '#FF6F91'];

const REASONS = [
  {
    img: '/renders/ingredient-chocolate-shards.webp',
    title: 'Chocolate we break ourselves',
    text: 'Seventy percent dark bars, snapped by hand into every chocolate batch.',
    color: '#6a2e1c',
    tilt: -5,
  },
  {
    img: '/renders/ingredient-blueberries.webp',
    title: 'Fruit at its best',
    text: 'Roasted, jammed or rippled through while the fruit is in season.',
    color: '#5b3fb5',
    tilt: 4,
  },
  {
    img: '/renders/ingredient-pistachios.webp',
    title: 'Nuts ground in house',
    text: 'Stone-ground pistachio paste, with chopped kernels kept for crunch.',
    color: '#4f7a1f',
    tilt: -3,
  },
  {
    img: '/renders/ingredient-mango.webp',
    title: 'Vegan without a catch',
    text: 'The mango sorbet is mango, cane sugar, lime and water. That is all.',
    color: '#d06a00',
    tilt: 6,
  },
  {
    img: '/renders/cone-double.webp',
    title: 'Cones with a snap',
    text: 'Plain, waffle or dipped in dark chocolate. Cups for anyone who prefers a spoon.',
    color: '#c41d4f',
    tilt: -4,
  },
];

/** Reasons as tilted cards that drift in sideways while the section holds still. */
export default function Why() {
  const root = useRef(null);
  useFieldZone(root, SUNNY);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
        const track = root.current.querySelector('[data-track]');
        const dist = () => track.scrollWidth - window.innerWidth + window.innerWidth * 0.08;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root.current,
            start: 'top top',
            end: () => `+=${dist()}`,
            scrub: 0.8,
            pin: true,
            invalidateOnRefresh: true,
          },
        });
        tl.fromTo(track, { x: () => window.innerWidth * 0.35 }, { x: () => -dist() + window.innerWidth * 0.35, ease: 'none' }, 0);
        gsap.utils.toArray('[data-why]').forEach((card, i) => {
          tl.fromTo(card, { rotate: Number(card.dataset.tilt) * 3, y: i % 2 ? 60 : -30 }, { rotate: Number(card.dataset.tilt), y: 0, ease: 'none' }, 0);
          tl.fromTo(card.querySelector('[data-ingredient]'), { rotate: -25, yPercent: 20 }, { rotate: 12, yPercent: -18, ease: 'none' }, 0);
        });
      });
      mm.add('(max-width: 860px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray('[data-why]').forEach((card) => {
          const st = { trigger: card, start: 'top bottom', end: 'top 50%', scrub: true };
          gsap.fromTo(
            card,
            { rotate: Number(card.dataset.tilt) * 2.5, y: 60 },
            { rotate: Number(card.dataset.tilt) * 0.6, y: 0, ease: 'none', scrollTrigger: st },
          );
          const ingredient = card.querySelector('[data-ingredient]');
          if (ingredient) {
            gsap.fromTo(
              ingredient,
              { rotate: -22, yPercent: 22 },
              { rotate: 10, yPercent: -16, ease: 'none', scrollTrigger: st },
            );
          }
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.why} data-field aria-labelledby="why-title">
      <h2 id="why-title" className={`${styles.title} condensed`}>
        Why it tastes like this
      </h2>
      <ul role="list" className={styles.track} data-track>
        {REASONS.map((r) => (
          <li key={r.title} className={styles.card} data-why data-tilt={r.tilt} style={{ '--c': r.color }}>
            <div className={styles.ingredient} data-ingredient>
              <Render src={r.img} alt="" sizes="200px" />
            </div>
            <h3 className={`${styles.cardTitle} display-tight`}>{r.title}</h3>
            <p>{r.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
