'use client';

import { useId, useRef, useState } from 'react';
import { FAQS } from '@/data/faq';
import { useFieldZone } from '@/lib/useFieldZone';
import styles from './Faq.module.css';

const PEACH = ['#FFB38A', '#FFE7CF', '#FF8FA9'];

function Item({ q, a }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={styles.item} data-open={open}>
      <h3>
        <button type="button" className={styles.q} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
          <span>{q}</span>
          <span className={styles.plus} aria-hidden="true" />
        </button>
      </h3>
      <div id={id} className={styles.a} aria-hidden={!open}>
        <div>
          <p>{a}</p>
        </div>
      </div>
    </div>
  );
}

/** Questions in two columns of pill rows that open in place. */
export default function Faq() {
  const root = useRef(null);
  useFieldZone(root, PEACH);
  return (
    <section ref={root} id="faq" className={styles.faq} data-field aria-labelledby="faq-title">
      <div className="wrap">
        <h2 id="faq-title" className={`${styles.title} condensed`}>
          Questions you were going to ask anyway
        </h2>
        <div className={styles.grid}>
          {FAQS.map((f) => (
            <Item key={f.q} {...f} />
          ))}
        </div>
      </div>
    </section>
  );
}
