'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { shop, mapsHref, whatsappHref } from '@/data/brand';
import { openStatus, shopClock } from '@/lib/hours';
import Render from '@/components/ui/Render';
import styles from './Visit.module.css';

// Monday first, the way people read a week
const WEEK = [1, 2, 3, 4, 5, 6, 0].map((d) => shop.hours.find((h) => h.day === d)).filter(Boolean);

/** Closing card: where to find the shop, when it is open, and three ways to reach it. */
export default function Visit() {
  const root = useRef(null);
  const [today, setToday] = useState(null);
  const [status, setStatus] = useState(null);

  // time-dependent bits render after mount, so server and client agree
  useEffect(() => {
    const now = new Date();
    setToday(shopClock(now).weekday);
    setStatus(openStatus(now));
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-visit-cone]',
          { yPercent: 40, rotate: 20 },
          { yPercent: -10, rotate: -12, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom 60%', scrub: true } },
        );
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="visit" className={styles.visit} aria-labelledby="visit-title">
      <div className={styles.card}>
        <div className={styles.cone} data-visit-cone aria-hidden="true">
          <Render src="/renders/cone-double.webp" alt="" sizes="(max-width: 720px) 34vw, 16vw" />
        </div>

        <div className={styles.main}>
          <h2 id="visit-title" className={`${styles.title} display`}>
            Come by for a scoop
          </h2>
          <p className={styles.address}>
            {shop.street}
            <br />
            {shop.city} {shop.postcode}
          </p>
          <span className="sample-tag">Sample address, hours and contact details</span>
          {status && (
            <p className={styles.status} data-open={status.open}>
              <span aria-hidden="true" />
              {status.text}
            </p>
          )}
          <div className={styles.actions}>
            <a className="btn" href={mapsHref()} target="_blank" rel="noreferrer">
              Get directions
            </a>
            <a className="btn btn-light" href={whatsappHref('Hi Mollo! ')} target="_blank" rel="noreferrer">
              Message on WhatsApp
            </a>
            <a className="btn btn-ghost" href={shop.phoneHref}>
              Call {shop.phone}
            </a>
          </div>
        </div>

        <div className={styles.side}>
          <h3 className={styles.hoursTitle}>Opening hours</h3>
          <dl className={styles.hours}>
            {WEEK.map((h) => (
              <div key={h.day} data-today={today === h.day || undefined}>
                <dt>{h.label}</dt>
                <dd>
                  {h.open} to {h.close}
                </dd>
              </div>
            ))}
          </dl>
          <p className={styles.small}>
            Pickup orders are ready in about {shop.pickup.leadMinutes} minutes. Delivery reaches {shop.delivery.radiusKm} km
            around the shop.
          </p>
          <p className={styles.small}>
            <a href={`mailto:${shop.email}`}>{shop.email}</a>
          </p>
        </div>
      </div>
    </section>
  );
}
