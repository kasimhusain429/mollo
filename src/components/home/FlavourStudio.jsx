'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { flavours, restingField } from '@/data/flavours';
import { productById } from '@/data/menu';
import { defaultOptions, fromPrice } from '@/lib/pricing';
import { money } from '@/lib/format';
import { setField } from '@/lib/field';
import { useCart } from '@/lib/cart';
import { prefersReducedMotion } from '@/components/gl/gl';
import { useScroll } from '@/components/chrome/Providers';
import Render from '@/components/ui/Render';
import PairLink from '@/components/ui/PairLink';
import styles from './FlavourStudio.module.css';

const N = flavours.length;

/**
 * Pinned flavour stage. The first screen lines all scoops up; each further screen
 * of scroll brings one flavour forward, re-colours the cream field and swaps the
 * hero scoop with a squash-and-stretch drop. The picker jumps straight to one.
 */
export default function FlavourStudio() {
  const root = useRef(null);
  const stRef = useRef(null);
  const activeRef = useRef(-1);
  const prevRef = useRef(-1);
  const hasMounted = useRef(false);
  const touchStart = useRef(null);
  const [active, setActive] = useState(-1);
  const { add } = useCart();
  const { lenis } = useScroll();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const i = Math.min(N - 1, Math.floor(self.progress * (N + 1) * 0.9999) - 1);
          if (i !== activeRef.current) {
            activeRef.current = i;
            setActive(i);
          }
        },
        onToggle: (self) => {
          if (!self.isActive) return;
          const i = activeRef.current;
          setField(i < 0 ? restingField : flavours[i].field);
        },
      });
      stRef.current = st;

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // reveal the intro line-up when the section first enters view
        gsap.fromTo(
          '[data-intro-scoop]',
          { yPercent: 40, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            stagger: 0.04,
            duration: 0.7,
            scrollTrigger: { trigger: root.current, start: 'top 75%', once: true },
          },
        );
        // the intro row bobs gently, out of step
        gsap.utils.toArray('[data-bob]').forEach((el, i) => {
          gsap.to(el, { y: -14, rotate: i % 2 ? 4 : -4, duration: 1.6 + (i % 3) * 0.3, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: i * 0.12 });
        });
      });

      return () => {
        st.kill();
        mm.revert();
      };
    },
    { scope: root },
  );

  // react to a new active flavour: colour, scoop swap, copy swap
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setField(active < 0 ? restingField : flavours[active].field);
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    if (prefersReducedMotion()) return;
    if (active < 0) {
      prevRef.current = -1;
      el.querySelectorAll('[data-scoop]').forEach((s) => gsap.set(s, { autoAlpha: 0 }));
      gsap.fromTo('[data-intro-scoop]', { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: 0.04, duration: 0.7, overwrite: true });
      return;
    }
    const scoop = el.querySelector(`[data-scoop="${active}"]`);
    const prev = prevRef.current >= 0 ? el.querySelector(`[data-scoop="${prevRef.current}"]`) : null;
    prevRef.current = active;
    // everything except the outgoing and incoming scoop is hidden outright
    el.querySelectorAll('[data-scoop]').forEach((s) => {
      if (s !== scoop && s !== prev) gsap.set(s, { autoAlpha: 0 });
    });
    if (prev && prev !== scoop) {
      gsap.to(prev, { yPercent: -50, xPercent: 20, rotate: 24, autoAlpha: 0, duration: 0.45, ease: 'power2.in', overwrite: true });
    }
    if (scoop) {
      gsap
        .timeline({ overwrite: true })
        .fromTo(scoop, { yPercent: -70, scaleY: 1.2, scaleX: 0.86, rotate: -18, autoAlpha: 0 }, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.in' })
        .to(scoop, { scaleY: 0.8, scaleX: 1.16, duration: 0.11, ease: 'power1.out' })
        .to(scoop, { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
    }
    const copy = el.querySelector(`[data-copy="${active}"]`);
    if (copy) {
      gsap.fromTo(copy.querySelectorAll('[data-line]'), { yPercent: 105 }, { yPercent: 0, duration: 0.8, stagger: 0.05, ease: 'power4.out', overwrite: true });
      gsap.fromTo(copy.querySelectorAll('[data-fade]'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05, delay: 0.15, overwrite: true });
    }
  }, [active]);

  const jump = (i) => {
    const st = stRef.current;
    if (!st) return;
    const y = st.start + ((i + 1 + 0.5) / (N + 1)) * (st.end - st.start);
    if (lenis) lenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const onTouchStart = (e) => {
    const t = e.touches?.[0];
    if (t) touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || active < 0) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      const next = dx < 0 ? Math.min(N - 1, active + 1) : Math.max(0, active - 1);
      if (next !== active) jump(next);
    }
  };

  const ink = active >= 0 ? flavours[active].ink : 'var(--cocoa)';

  return (
    <section
      ref={root}
      id="flavours"
      className={styles.studio}
      data-field
      data-theme={active >= 0 && flavours[active].ink.toLowerCase().startsWith('#f') ? 'dark' : 'light'}
      style={{ '--n': N + 1, '--ink': ink }}
      aria-labelledby="flavours-title"
    >
      <div className={styles.sticky}>
        {/* first screen: the full line-up */}
        <div className={styles.intro} data-state={active < 0 ? 'on' : 'off'} aria-hidden={active >= 0}>
          <h2 id="flavours-title" className={`${styles.introTitle} display`}>
            Eight flavours, churned this morning
          </h2>
          <ul role="list" className={styles.row}>
            {flavours.map((f, i) => (
              <li key={f.id} data-intro-scoop>
                <button type="button" className={styles.rowItem} onClick={() => jump(i)} tabIndex={active >= 0 ? -1 : 0}>
                  <span data-bob className={styles.rowImg}>
                    <Render src={f.image} alt="" sizes="12vw" />
                  </span>
                  <span className={styles.rowName}>{f.short}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className={styles.hint}>Keep scrolling to taste them one by one.</p>
        </div>

        {/* one screen per flavour */}
        <div className={styles.stage} data-state={active >= 0 ? 'on' : 'off'} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className={styles.copyWrap}>
            {flavours.map((f, i) => {
              const product = productById[`scoop-${f.id}`];
              return (
                <article key={f.id} className={styles.copy} data-copy={i} data-active={i === active} aria-hidden={i !== active}>
                  <h3 className={`${styles.name} display`}>
                    {f.name.split(' ').reduce((lines, w) => {
                      // two-ish lines, kept as whole words
                      const last = lines[lines.length - 1];
                      if (last && (last + ' ' + w).length <= 11) lines[lines.length - 1] = `${last} ${w}`;
                      else lines.push(w);
                      return lines;
                    }, []).map((line, li) => (
                      <span key={`${line}-${li}`} className={styles.mask}>
                        <span data-line>{line}</span>
                      </span>
                    ))}
                  </h3>
                  <p className={styles.note} data-fade>
                    {f.note}
                  </p>
                  <p className={styles.desc} data-fade>
                    {f.description}
                  </p>
                  <ul role="list" className={styles.tags} data-fade aria-label="Dietary and allergens">
                    {f.dietary.map((d) => (
                      <li key={d} className="chip">
                        {d}
                      </li>
                    ))}
                    <li className="chip">Contains {f.allergens.join(', ').toLowerCase()}</li>
                  </ul>
                  <div className={styles.actions} data-fade>
                    <button
                      type="button"
                      className="btn"
                      tabIndex={i === active ? 0 : -1}
                      onClick={() => add(product.id, defaultOptions(product), 1)}
                    >
                      Add a scoop, {money(fromPrice(product))}
                    </button>
                    <PairLink href={`/menu?item=${product.id}`} tone="light" tabIndex={i === active ? 0 : -1}>
                      Sizes and toppings
                    </PairLink>
                  </div>
                </article>
              );
            })}
          </div>

          <div className={styles.scoopWrap} aria-hidden="true">
            {flavours.map((f, i) => (
              <div key={f.id} className={styles.scoop} data-scoop={i} data-active={i === active}>
                <Render src={f.image} alt="" sizes="(max-width: 720px) 70vw, 40vw" />
              </div>
            ))}
            <div className={styles.shadow} />
          </div>

          <nav className={styles.picker} aria-label="Choose a flavour">
            <p className={styles.pickerLabel}>Choose a flavour</p>
            <ul role="list">
              {flavours.map((f, i) => (
                <li key={f.id}>
                  <button
                    type="button"
                    className={styles.pick}
                    aria-current={i === active ? 'true' : undefined}
                    onClick={() => jump(i)}
                    title={f.short}
                  >
                    <Render src={f.image} alt={f.short} sizes="48px" />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
