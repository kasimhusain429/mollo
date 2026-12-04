'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { useCart } from '@/lib/cart';
import { cartRules } from '@/lib/pricing';
import { money, plural } from '@/lib/format';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/components/gl/gl';
import TLink from './TLink';
import { useScroll } from './Providers';
import styles from './CartDrawer.module.css';

export default function CartDrawer() {
  const { lines, count, totals, open, setOpen, setQty, remove } = useCart();
  const { stop, start } = useScroll();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const returnFocus = useRef(null);
  const wasOpen = useRef(false);
  const rules = cartRules(lines);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;
    gsap.killTweensOf(panel);
    if (open) {
      wasOpen.current = true;
      returnFocus.current = document.activeElement;
      stop('cart-drawer');
      if (!prefersReducedMotion()) {
        gsap.fromTo(panel, { xPercent: 104 }, { xPercent: 0, duration: 0.7, ease: 'power4.out' });
      }
      requestAnimationFrame(() => closeRef.current?.focus());
    } else if (wasOpen.current) {
      wasOpen.current = false;
      start('cart-drawer');
      // slide out, then hand the closed position back to the stylesheet
      const reset = () => gsap.set(panel, { clearProps: 'transform' });
      if (prefersReducedMotion()) reset();
      else gsap.to(panel, { xPercent: 104, duration: 0.45, ease: 'power3.in', onComplete: reset });
      if (panel.contains(document.activeElement)) returnFocus.current?.focus?.();
    }
    const onKey = (e) => {
      if (!open) return;
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'Tab') {
        // keep focus inside the drawer while it is open
        const f = panel.querySelectorAll('a[href], button:not([disabled]), input, select');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      start('cart-drawer');
    };
  }, [open, setOpen, stop, start]);

  return (
    <div className={styles.root} data-open={open} aria-hidden={!open}>
      <button type="button" className={styles.scrim} tabIndex={-1} aria-label="Close bag" onClick={() => setOpen(false)} />
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-title"
        inert={!open ? true : undefined}
      >
        <div className={styles.head}>
          <h2 id="bag-title" className="display-tight">
            Your bag
          </h2>
          <span className={styles.headCount}>{plural(count, 'item')}</span>
          <button ref={closeRef} type="button" className={styles.close} onClick={() => setOpen(false)}>
            Close
          </button>
        </div>

        {lines.length === 0 ? (
          <div className={styles.empty}>
            <p className="display-tight">Nothing scooped yet.</p>
            <p className="muted">Pick a flavour from the menu and it will wait for you here.</p>
            <TLink href="/menu" className="btn" onClick={() => setOpen(false)}>
              Browse the menu
            </TLink>
          </div>
        ) : (
          <>
            <ul role="list" className={styles.lines}>
              {lines.map((l) => (
                <li key={l.key} className={styles.line}>
                  <div className={styles.thumb}>
                    <Image src={l.image} alt="" width={96} height={96} sizes="96px" />
                  </div>
                  <div className={styles.lineBody}>
                    <p className={styles.lineName}>{l.name}</p>
                    {l.summary && <p className={styles.lineSummary}>{l.summary}</p>}
                    <div className={styles.lineControls}>
                      <div className={styles.stepper} role="group" aria-label={`Quantity of ${l.name}`}>
                        <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label="One fewer">
                          −
                        </button>
                        <output aria-live="polite">{l.qty}</output>
                        <button type="button" onClick={() => setQty(l.key, l.qty + 1)} aria-label="One more" disabled={l.qty >= 20}>
                          +
                        </button>
                      </div>
                      <button type="button" className={styles.remove} onClick={() => remove(l.key)}>
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className={styles.linePrice}>{money(l.total)}</p>
                </li>
              ))}
            </ul>

            <div className={styles.foot}>
              {rules.pickupOnly && (
                <p className={styles.note}>
                  Your bag has a cake, so this order is pickup only and needs {rules.leadTimeHours} hours' notice.
                </p>
              )}
              <div className={styles.total}>
                <span>Subtotal</span>
                <span>{money(totals.subtotal)}</span>
              </div>
              <p className={styles.small}>Delivery and pickup time are chosen at checkout.</p>
              <TLink href="/checkout" className={`btn ${styles.checkout}`} onClick={() => setOpen(false)}>
                Go to checkout
              </TLink>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
