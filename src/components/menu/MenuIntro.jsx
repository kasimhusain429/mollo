'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { restingField } from '@/data/flavours';
import { useFieldZone } from '@/lib/useFieldZone';

export default function MenuIntro({ className, children }) {
  const root = useRef(null);
  useFieldZone(root, restingField, { start: 'top top', end: 'bottom 40%' });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-menu-reveal]',
          { y: 22, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, stagger: 0.08, duration: 0.75, ease: 'power3.out' },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className={className} data-field>
      {children}
    </section>
  );
}
