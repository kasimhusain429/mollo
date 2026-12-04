'use client';

import { useMemo, useRef, useState } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { flavours, flavourById } from '@/data/flavours';
import { productById } from '@/data/menu';
import { defaultOptions, fromPrice } from '@/lib/pricing';
import { money } from '@/lib/format';
import { setField } from '@/lib/field';
import { useCart } from '@/lib/cart';
import { useFieldZone } from '@/lib/useFieldZone';
import { prefersReducedMotion } from '@/components/gl/gl';
import Render from '@/components/ui/Render';
import styles from './Quiz.module.css';

const LILAC = ['#E2CCFF', '#FFF0F5', '#BFA6F0'];

const QUESTIONS = [
  {
    q: 'When are you eating it?',
    a: [
      { label: 'Late morning', score: { vanilla: 2, strawberry: 1 } },
      { label: 'A long lunch', score: { pistachio: 2, caramel: 1 } },
      { label: 'Golden hour', score: { mango: 2, strawberry: 1 } },
      { label: 'After dark', score: { chocolate: 2, sesame: 1 } },
    ],
  },
  {
    q: 'What are you in the mood for?',
    a: [
      { label: 'Fruity and bright', score: { strawberry: 2, mango: 2, blueberry: 1 } },
      { label: 'Nutty and savoury', score: { pistachio: 2, sesame: 2 } },
      { label: 'Rich and deep', score: { chocolate: 2, caramel: 1 } },
      { label: 'Soft and creamy', score: { vanilla: 2, blueberry: 1, caramel: 1 } },
    ],
  },
  {
    q: 'And the texture?',
    a: [
      { label: 'Ripples and swirls', score: { caramel: 2, blueberry: 2 } },
      { label: 'Something crunchy', score: { pistachio: 1, chocolate: 1, sesame: 1 } },
      { label: 'Smooth all the way', score: { vanilla: 1, mango: 2 } },
    ],
  },
];

// background scoops: x/y in %, size in vw, depth for parallax and blur
const FLOATERS = flavours.flatMap((f, i) => [
  { src: f.image, x: (i * 13 + 4) % 96, y: (i * 37) % 90, s: 6 + (i % 3) * 3, d: 0.4 + (i % 4) * 0.3 },
  { src: f.image, x: (i * 29 + 52) % 96, y: (i * 23 + 40) % 95, s: 4 + (i % 2) * 2, d: 0.2 + (i % 3) * 0.2 },
]);

function pickFlavour(answers) {
  const totals = {};
  answers.forEach((a) => Object.entries(a.score).forEach(([k, v]) => (totals[k] = (totals[k] || 0) + v)));
  return flavours.reduce((best, f) => ((totals[f.id] || 0) > (totals[best.id] || 0) ? f : best), flavours[0]);
}

export default function Quiz() {
  const root = useRef(null);
  const card = useRef(null);
  const [answers, setAnswers] = useState([]);
  const { add } = useCart();
  useFieldZone(root, LILAC);

  const step = answers.length;
  const done = step >= QUESTIONS.length;
  const result = useMemo(() => (done ? pickFlavour(answers) : null), [done, answers]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray('[data-floater]').forEach((el) => {
          const d = Number(el.dataset.d);
          gsap.fromTo(
            el,
            { yPercent: 160 * d, rotate: -30 * d },
            { yPercent: -160 * d, rotate: 30 * d, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const bounce = () => {
    if (!card.current || prefersReducedMotion()) return;
    gsap.fromTo(card.current, { scaleY: 0.94, scaleX: 1.04 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
  };

  const answer = (a) => {
    const next = [...answers, a];
    setAnswers(next);
    if (next.length >= QUESTIONS.length) setField(pickFlavour(next).field);
    bounce();
  };

  const restart = () => {
    setAnswers([]);
    setField(LILAC);
    bounce();
  };

  const product = result ? productById[`scoop-${result.id}`] : null;

  return (
    <section ref={root} className={styles.quiz} data-field aria-labelledby="quiz-title">
      <div className={styles.floaters} aria-hidden="true">
        {FLOATERS.map((f, i) => (
          <div
            key={i}
            className={styles.floater}
            data-floater
            data-d={f.d}
            data-blur={f.d < 0.5 || undefined}
            style={{ left: `${f.x}%`, top: `${f.y}%`, '--s': `${f.s}vw`, opacity: 0.5 + f.d * 0.4 }}
          >
            <Render src={f.src} alt="" sizes="10vw" loading="lazy" />
          </div>
        ))}
      </div>

      <div className={styles.center}>
        <p className={styles.kicker}>Can&apos;t decide?</p>
        <h2 id="quiz-title" className={`${styles.title} display`}>
          Find your flavour
        </h2>

        <div ref={card} className={styles.card} aria-live="polite">
          {!done ? (
            <>
              <p className={styles.progress}>
                Question {step + 1} of {QUESTIONS.length}
              </p>
              <h3 className={`${styles.q} display-tight`}>{QUESTIONS[step].q}</h3>
              <div className={styles.answers}>
                {QUESTIONS[step].a.map((a) => (
                  <button key={a.label} type="button" className={styles.answer} onClick={() => answer(a)}>
                    {a.label}
                  </button>
                ))}
              </div>
              {step > 0 && (
                <button
                  type="button"
                  className={styles.back}
                  onClick={() => {
                    setAnswers(answers.slice(0, -1));
                    bounce();
                  }}
                >
                  Back
                </button>
              )}
            </>
          ) : (
            <div className={styles.result}>
              <div className={styles.resultImg}>
                <Render src={result.image} alt="" sizes="220px" />
              </div>
              <div className={styles.resultText}>
                <p className={styles.progress}>You&apos;re a</p>
                <h3 className={`${styles.q} display-tight`}>{flavourById[result.id].name}</h3>
                <p>{result.note}.</p>
                <div className={styles.resultActions}>
                  <button type="button" className="btn" onClick={() => add(product.id, defaultOptions(product), 1)}>
                    Add a scoop, {money(fromPrice(product))}
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={restart}>
                    Try again
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
