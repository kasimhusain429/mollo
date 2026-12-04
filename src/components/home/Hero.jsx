'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { onIntroDone } from '@/lib/intro';
import { restingField } from '@/data/flavours';
import { useFieldZone } from '@/lib/useFieldZone';
import MeltWordmark from '@/components/gl/MeltWordmark';
import PairLink from '@/components/ui/PairLink';
import Render from '@/components/ui/Render';
import TLink from '@/components/chrome/TLink';
import styles from './Hero.module.css';

// depth: how strongly a piece follows the cursor and drifts on scroll (negative = behind the word)
const PIECES = [
  { src: '/renders/scoop-blueberry.webp', alt: '', cls: 'p1', depth: -0.5, rot: -14 },
  { src: '/renders/scoop-pistachio.webp', alt: '', cls: 'p2', depth: -0.8, rot: 10 },
  { src: '/renders/cone-double.webp', alt: 'A double waffle cone of strawberry and pistachio', cls: 'p3', depth: 1.2, rot: -11 },
  { src: '/renders/scoop-strawberry.webp', alt: '', cls: 'p4', depth: 1, rot: 9 },
  { src: '/renders/scoop-mango.webp', alt: '', cls: 'p5', depth: 0.6, rot: -6 },
  { src: '/renders/scoop-chocolate.webp', alt: '', cls: 'p6', depth: 1.4, rot: 12 },
];

export default function Hero() {
  const root = useRef(null);
  const motion = useRef({ melt: 0, fill: 0 });
  useFieldZone(root, restingField, { start: 'top top', end: 'bottom 40%' });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const pieces = gsap.utils.toArray('[data-piece]');

      mm.add('(prefers-reduced-motion: reduce)', () => {
        motion.current.fill = 1;
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(pieces, { autoAlpha: 0 });
        gsap.set('[data-reveal]', { autoAlpha: 0, y: 24 });

        const intro = gsap.timeline({ paused: true });
        intro
          .to(motion.current, { fill: 1, duration: 1.9, ease: 'power2.inOut' }, 0)
          .to(
            pieces,
            {
              keyframes: [
                { autoAlpha: 1, yPercent: -90, scaleY: 1.15, scaleX: 0.9, duration: 0 },
                { yPercent: 0, duration: 0.55, ease: 'power2.in' },
                { scaleY: 0.82, scaleX: 1.14, duration: 0.12, ease: 'power1.out' },
                { scaleY: 1, scaleX: 1, duration: 0.8, ease: 'elastic.out(1, 0.38)' },
              ],
              stagger: { each: 0.09, from: 'random' },
            },
            0.5,
          )
          .to('[data-reveal]', { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08 }, 1.2);
        const off = onIntroDone(() => intro.play());

        // scroll: the word melts, the scoops drift up and apart
        const scrub = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true },
        });
        scrub.to(motion.current, { melt: 1, ease: 'none' }, 0);
        const sideFor = (el) => (el.offsetLeft + el.offsetWidth / 2 < window.innerWidth / 2 ? -1 : 1);
        pieces.forEach((el) => {
          const d = Number(el.dataset.depth);
          scrub.to(
            el.querySelector('[data-float]'),
            {
              yPercent: -60 * Math.abs(d) - 20,
              xPercent: () => sideFor(el) * 30 * Math.abs(d),
              rotate: () => sideFor(el) * 18 * d,
              ease: 'none',
            },
            0,
          );
        });
        scrub.fromTo('[data-bottom]', { y: 0, autoAlpha: 1 }, { y: -40, autoAlpha: 0, ease: 'none' }, 0.55);

        // gentle ambient float on touch screens where hover parallax isn't active
        const coarse = window.matchMedia('(pointer: coarse)').matches;
        if (coarse) {
          pieces.forEach((el, i) => {
            const idle = el.querySelector('[data-idle]');
            if (!idle) return;
            gsap.to(idle, {
              y: i % 2 ? -7 : 7,
              rotate: i % 2 ? 2.5 : -2.5,
              duration: 2.4 + (i % 3) * 0.45,
              yoyo: true,
              repeat: -1,
              ease: 'sine.inOut',
              delay: i * 0.18,
            });
          });
        }

        // cursor & touch-drag parallax, one quickTo per piece
        const movers = pieces.map((el) => {
          const tilt = el.querySelector('[data-tilt]');
          return {
            d: Number(el.dataset.depth),
            x: gsap.quickTo(tilt, 'x', { duration: 1.1, ease: 'power3' }),
            y: gsap.quickTo(tilt, 'y', { duration: 1.1, ease: 'power3' }),
          };
        });
        const onMove = (e) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          movers.forEach((m) => {
            m.x(nx * 38 * m.d);
            m.y(ny * 26 * m.d);
          });
        };
        const onUp = (e) => {
          if (e.pointerType !== 'mouse') {
            movers.forEach((m) => {
              m.x(0);
              m.y(0);
            });
          }
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onMove, { passive: true });
        window.addEventListener('pointerup', onUp, { passive: true });
        window.addEventListener('pointercancel', onUp, { passive: true });

        return () => {
          off();
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerdown', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.hero} data-field aria-label="Mollo">
      <div className={styles.sticky}>
        <div className={styles.stage}>
          {PIECES.map((p, i) => (
            <div
              key={p.src}
              className={`${styles.piece} ${styles[p.cls]}`}
              data-piece
              data-depth={p.depth}
              style={{ '--rot': `${p.rot}deg`, zIndex: p.depth < 0 ? 0 : 2 }}
            >
              <div data-float className={styles.float}>
                <div data-tilt>
                  <div data-idle>
                    <Render
                      src={p.src}
                      alt={p.alt}
                      priority={i > 1}
                      sizes="(max-width: 720px) 34vw, 20vw"
                      className={styles.img}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
          <MeltWordmark motion={motion} className={styles.word} />
        </div>

        <div className={`wrap ${styles.bottom}`} data-bottom>
          <p className={styles.tagline} data-reveal>
            Slow-churned every morning from real fruit and whole milk, then scooped by hand until late.
          </p>
          <div className={styles.ctas} data-reveal>
            <PairLink href="/menu">Order for pickup</PairLink>
            <TLink href="/#flavours" className="btn btn-ghost">
              Meet the flavours
            </TLink>
          </div>
        </div>
      </div>
    </section>
  );
}
