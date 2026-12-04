'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { flavours, flavourById } from '@/data/flavours';
import { defaultOptions, resolveLine, MAX_QTY } from '@/lib/pricing';
import { money } from '@/lib/format';
import { useCart } from '@/lib/cart';
import { useScroll } from '@/components/chrome/Providers';
import ProductImage from '@/components/ui/ProductImage';
import Render from '@/components/ui/Render';
import styles from './ProductSheet.module.css';

function priceTag(price) {
  if (!price) return null;
  return <span className={styles.delta}>+{money(price)}</span>;
}

/** Product detail and options in a native modal dialog. */
export default function ProductSheet({ product, onClose }) {
  const dialog = useRef(null);
  const { add } = useCart();
  const { stop, start } = useScroll();
  const [options, setOptions] = useState(() => defaultOptions(product));
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return undefined;
    if (!d.open) d.showModal();
    stop('product-sheet');
    return () => start('product-sheet');
  }, [stop, start]);

  const line = useMemo(() => resolveLine({ productId: product.id, options, qty }), [product.id, options, qty]);
  const flavour = product.flavour ? flavourById[product.flavour] : null;

  const setOne = (gid, cid) => setOptions((o) => ({ ...o, groups: { ...o.groups, [gid]: cid } }));
  const toggleMany = (g, cid) =>
    setOptions((o) => {
      const cur = o.groups[g.id] || [];
      const next = cur.includes(cid) ? cur.filter((x) => x !== cid) : [...cur, cid].slice(0, g.max || 99);
      return { ...o, groups: { ...o.groups, [g.id]: next } };
    });
  const setPick = (i, id) =>
    setOptions((o) => {
      const next = [...o.flavours];
      next[i] = id;
      return { ...o, flavours: next };
    });

  const submit = (e) => {
    e.preventDefault();
    if (!line.ok) return;
    add(product.id, options, qty);
    dialog.current?.close();
  };

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <form className={styles.sheet} onSubmit={submit}>
        <div className={styles.media}>
          <ProductImage product={product} sizes="(max-width: 860px) 100vw, 40vw" priority />
        </div>

        <div className={styles.body}>
          <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
            Close
          </button>
          <h2 id="sheet-title" className={`${styles.title} display-tight`}>
            {product.name}
          </h2>
          <p className={styles.desc}>{product.description}</p>

          {(product.dietary?.length > 0 || product.allergens?.length > 0) && (
            <ul role="list" className={styles.tags}>
              {product.dietary?.map((d) => (
                <li key={d} className="chip">
                  {d}
                </li>
              ))}
              {product.allergens?.length > 0 && <li className="chip">Contains {product.allergens.join(', ').toLowerCase()}</li>}
            </ul>
          )}
          {flavour && (
            <p className={styles.ingredients}>
              <strong>Ingredients:</strong> {flavour.ingredients.join(', ')}.
            </p>
          )}
          {product.leadTimeHours > 0 && (
            <p className={styles.notice}>
              Made to order: needs {product.leadTimeHours} hours&apos; notice{product.pickupOnly ? ' and is pickup only' : ''}.
            </p>
          )}

          {product.pick && (
            <fieldset className={styles.group}>
              <legend>{product.pick.label}</legend>
              <div className={styles.picks}>
                {options.flavours.map((id, i) => (
                  <label key={i} className={styles.pick}>
                    <span className={styles.pickImg}>
                      <Render src={flavourById[id]?.image} alt="" sizes="48px" />
                    </span>
                    <span className="sr-only">Flavour {i + 1}</span>
                    <select value={id} onChange={(e) => setPick(i, e.target.value)}>
                      {flavours.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {product.groups?.map((g) => {
            const base = g.kind === 'one' ? Math.min(...g.choices.map((c) => c.price)) : 0;
            const chosen = options.groups[g.id];
            return (
              <fieldset key={g.id} className={styles.group}>
                <legend>
                  {g.label}
                  {g.kind === 'many' && g.max ? <span className={styles.hint}>, up to {g.max}</span> : null}
                </legend>
                <div className={styles.choices}>
                  {g.choices.map((c) => {
                    const checked = g.kind === 'one' ? chosen === c.id : (chosen || []).includes(c.id);
                    const full = g.kind === 'many' && !checked && (chosen || []).length >= (g.max || 99);
                    return (
                      <label key={c.id} className={styles.choice} data-checked={checked} data-disabled={full}>
                        <input
                          type={g.kind === 'one' ? 'radio' : 'checkbox'}
                          name={`${product.id}-${g.id}`}
                          checked={checked}
                          disabled={full}
                          onChange={() => (g.kind === 'one' ? setOne(g.id, c.id) : toggleMany(g, c.id))}
                        />
                        <span>
                          {c.label}
                          {c.detail && <span className={styles.detail}> {c.detail}</span>}
                        </span>
                        {priceTag(c.price - base)}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <div className={styles.foot}>
            <div className={styles.stepper} role="group" aria-label="Quantity">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer" disabled={qty <= 1}>
                −
              </button>
              <output aria-live="polite">{qty}</output>
              <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="One more" disabled={qty >= MAX_QTY}>
                +
              </button>
            </div>
            <button type="submit" className={`btn ${styles.addBtn}`} disabled={!line.ok}>
              {line.ok ? `Add to bag, ${money(line.total)}` : 'Finish your choices'}
            </button>
          </div>
          {!line.ok && <p className={styles.error}>{line.error}</p>}
        </div>
      </form>
    </dialog>
  );
}
