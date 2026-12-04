'use client';

import { useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { brand, shop, mapsHref, whatsappHref, SAMPLE_NOTICE } from '@/data/brand';
import { photoCredit } from '@/data/photos';
import { useFieldZone } from '@/lib/useFieldZone';
import TLink from './TLink';
import styles from './Footer.module.css';

const LINKS = [
  { href: '/#flavours', label: 'Flavours' },
  { href: '/menu', label: 'Menu' },
  { href: '/#kitchen', label: 'Our kitchen' },
  { href: '/#faq', label: 'Questions' },
  { href: '/#visit', label: 'Visit' },
];

// deeper berry so white type keeps its contrast
const FOOTER_FIELD = ['#E8306A', '#F2734F', '#A9133F'];

export default function Footer() {
  const root = useRef(null);
  useFieldZone(root, FOOTER_FIELD, { start: 'top 80%', end: 'bottom top' });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // the letters rise out of a puddle as the footer arrives
        gsap.fromTo(
          '[data-letter]',
          { scaleY: 0.18, scaleX: 1.25, yPercent: 30, transformOrigin: '50% 100%' },
          {
            scaleY: 1,
            scaleX: 1,
            yPercent: 0,
            ease: 'elastic.out(1, 0.45)',
            duration: 1.4,
            stagger: 0.07,
            scrollTrigger: { trigger: root.current, start: 'top 85%' },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const year = new Date().getFullYear();

  return (
    <footer ref={root} className={styles.footer} data-field data-theme="dark">
      <div className={`${styles.word} display`} aria-hidden="true">
        {'mollo'.split('').map((c, i) => (
          <span key={i} data-letter>
            {c}
          </span>
        ))}
      </div>

      <div className={`wrap ${styles.row}`}>
        <nav aria-label="Footer">
          <ul role="list" className={styles.links}>
            {LINKS.map((l) => (
              <li key={l.href}>
                <TLink href={l.href} className="pill">
                  {l.label}
                </TLink>
              </li>
            ))}
          </ul>
        </nav>
        <address className={styles.addr}>
          <a href={mapsHref()} target="_blank" rel="noreferrer">
            {brand.legalName}, {shop.street}, {shop.city}
          </a>
          <span className={styles.contact}>
            <a href={shop.phoneHref}>{shop.phone}</a>
            <a href={whatsappHref('Hi Mollo!')}>WhatsApp</a>
            <a href={`mailto:${shop.email}`}>{shop.email}</a>
          </span>
        </address>
      </div>

      <div className={`wrap ${styles.base}`}>
        <p>
          © {year} {brand.legalName}
        </p>
        <p className={styles.notice}>
          <span className="sample-tag">Sample</span> {SAMPLE_NOTICE}
        </p>
        <p>
          <a href={photoCredit.href} target="_blank" rel="noreferrer">
            {photoCredit.label}
          </a>
        </p>
      </div>
    </footer>
  );
}
