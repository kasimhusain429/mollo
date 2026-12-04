'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useCart } from '@/lib/cart';
import { openStatus } from '@/lib/hours';
import { shop, mapsHref } from '@/data/brand';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/components/gl/gl';
import TLink from './TLink';
import { useScroll } from './Providers';
import styles from './Header.module.css';

const LINKS = [
  { href: '/#flavours', label: 'Flavours' },
  { href: '/menu', label: 'Menu' },
  { href: '/#kitchen', label: 'Our kitchen' },
  { href: '/#visit', label: 'Visit' },
];

function OpenChip({ className = '' }) {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    const update = () => setStatus(openStatus(new Date()));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, []);
  if (!status) return <span className={`${styles.status} ${className}`} aria-hidden="true" />;
  return (
    <TLink href="/#visit" className={`${styles.status} ${className}`} data-open={status.open}>
      <span className={styles.dot} aria-hidden="true" />
      {status.text}
    </TLink>
  );
}

export default function Header() {
  const { count, setOpen, hydrated } = useCart();
  const { lenis, stop, start } = useScroll();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [theme, setTheme] = useState('light');
  const overlayRef = useRef(null);
  const bump = useRef(null);
  const prevCount = useRef(count);

  // hide on the way down, return on the way up
  useEffect(() => {
    let lastY = window.scrollY;
    const sync = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      // whichever section sits under the header decides whether it goes light-on-dark
      const under = document.elementsFromPoint(window.innerWidth / 2, 36).find((el) => !el.closest('header'));
      setTheme(under?.closest('[data-theme]')?.dataset.theme === 'dark' ? 'dark' : 'light');
      if (Math.abs(y - lastY) > 6) setHidden(y > lastY && y > 320);
      lastY = y;
    };
    sync();
    const id = requestAnimationFrame(sync);
    window.addEventListener('scroll', sync, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('scroll', sync);
    };
  }, [lenis, pathname]);

  useEffect(() => setMenuOpen(false), [pathname]);

  // little squish on the bag when something lands in it
  useEffect(() => {
    if (hydrated && count > prevCount.current && bump.current && !prefersReducedMotion()) {
      gsap.fromTo(bump.current, { scale: 1.35 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    }
    prevCount.current = count;
  }, [count, hydrated]);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return undefined;
    if (menuOpen) {
      stop('mobile-menu');
      if (!prefersReducedMotion()) {
        gsap.fromTo(el.querySelectorAll('[data-item]'), { yPercent: 110 }, { yPercent: 0, stagger: 0.06, duration: 0.8, ease: 'power4.out' });
      }
    } else {
      start('mobile-menu');
    }
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      start('mobile-menu');
    };
  }, [menuOpen, stop, start]);

  return (
    <>
      <header className={styles.header} data-hidden={hidden && !menuOpen} data-solid={solid} data-theme={menuOpen ? 'dark' : theme}>
        <TLink href="/" className={`${styles.logo} display`} aria-label="Mollo, home">
          mollo
        </TLink>

        <nav className={styles.nav} aria-label="Main">
          <ul role="list">
            {LINKS.map((l) => (
              <li key={l.href}>
                <TLink href={l.href} className={styles.navLink} aria-current={pathname === l.href ? 'page' : undefined}>
                  {l.label}
                </TLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.right}>
          <OpenChip className={styles.statusDesktop} />
          <button type="button" className={styles.bag} onClick={() => setOpen(true)} aria-label={`Open your bag, ${count} items`}>
            <span>Bag</span>
            <span ref={bump} className={styles.count} data-empty={count === 0}>
              {hydrated ? count : 0}
            </span>
          </button>
          <button
            type="button"
            className={styles.burger}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
            <span className={styles.burgerLines} data-open={menuOpen} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div id="site-menu" ref={overlayRef} className={styles.overlay} data-open={menuOpen} hidden={!menuOpen}>
        <nav aria-label="Mobile">
          <ul role="list" className={styles.overlayList}>
            {LINKS.map((l) => (
              <li key={l.href} className={styles.overlayItem}>
                <TLink href={l.href} data-item className="display" onClick={() => setMenuOpen(false)}>
                  {l.label}
                </TLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.overlayFoot}>
          <OpenChip />
          <a href={mapsHref()} target="_blank" rel="noreferrer" className={styles.overlayAddr}>
            {shop.street}, {shop.city} <span className="sample-tag">Sample</span>
          </a>
        </div>
      </div>
    </>
  );
}
