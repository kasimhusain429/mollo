'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { products, categories } from '@/data/menu';
import { defaultOptions, fromPrice } from '@/lib/pricing';
import { money } from '@/lib/format';
import { useCart } from '@/lib/cart';
import ProductImage from '@/components/ui/ProductImage';
import PairLink, { Arrow } from '@/components/ui/PairLink';
import TLink from '@/components/chrome/TLink';
import styles from './CounterRail.module.css';

const PICKS = [
  'scoop-strawberry',
  'cone-mix',
  'shake-thick',
  'sundae-fudge',
  'scoop-pistachio',
  'sundae-shortcake',
  'pint-chocolate',
  'cake-tutti',
];
const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));

/** Bestsellers on a draggable rail, each one a tap away from the bag. */
export default function CounterRail() {
  const root = useRef(null);
  const rail = useRef(null);
  const drag = useRef(null);
  const { add } = useCart();
  const items = PICKS.map((id) => products.find((p) => p.id === id)).filter(Boolean);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-rail-card]',
          { y: 28, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            stagger: 0.06,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: { trigger: root.current, start: 'top 80%', once: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const step = (dir) => {
    const el = rail.current;
    const card = el?.querySelector('li');
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.offsetWidth + 20) * 2, behavior: 'smooth' });
  };

  // mouse drag-to-scroll; touch already scrolls natively
  const onDown = (e) => {
    if (e.pointerType !== 'mouse') return;
    drag.current = { x: e.clientX, left: rail.current.scrollLeft, moved: false };
    rail.current.dataset.dragging = 'true';
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 4) drag.current.moved = true;
    rail.current.scrollLeft = drag.current.left - dx;
  };
  const onUp = () => {
    if (!drag.current) return;
    rail.current.dataset.dragging = 'false';
    setTimeout(() => {
      drag.current = null;
    }, 0);
  };
  const guardClick = (e) => {
    if (drag.current?.moved) e.preventDefault();
  };

  return (
    <section ref={root} className={styles.counter} aria-labelledby="counter-title">
      <div className={styles.intro}>
        <h2 id="counter-title" className={`${styles.title} display`}>
          On the counter today
        </h2>
        <p className={styles.lede}>The ones people come back for. Add them now and collect when you&apos;re passing.</p>
        <PairLink href="/menu">Full menu</PairLink>
        <div className={styles.nav}>
          <button type="button" onClick={() => step(-1)} aria-label="Scroll back">
            <Arrow className={styles.flip} />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Scroll forward">
            <Arrow />
          </button>
        </div>
      </div>

      <ul
        ref={rail}
        role="list"
        className={styles.rail}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        onClickCapture={guardClick}
      >
        {items.map((p) => {
          const needsChoice = Boolean(p.pick) || p.leadTimeHours;
          return (
            <li key={p.id} className={styles.card} data-rail-card>
              <TLink href={`/menu?item=${p.id}`} className={styles.media} draggable={false}>
                <ProductImage product={p} sizes="(max-width: 720px) 70vw, 22vw" />
              </TLink>
              <div className={styles.meta}>
                <span className={styles.tag}>{catLabel[p.category]}</span>
                {p.bestseller && <span className={styles.tag}>Bestseller</span>}
              </div>
              <h3 className={styles.name}>{p.name}</h3>
              <div className={styles.buy}>
                <span className={styles.price}>
                  {p.groups?.length ? 'from ' : ''}
                  {money(fromPrice(p))}
                </span>
                {needsChoice ? (
                  <TLink href={`/menu?item=${p.id}`} className="btn btn-small btn-ghost">
                    {p.pick ? 'Choose flavours' : 'Order ahead'}
                  </TLink>
                ) : (
                  <button type="button" className="btn btn-small" onClick={() => add(p.id, defaultOptions(p), 1)}>
                    Add to bag
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
