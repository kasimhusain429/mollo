'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useCart } from '@/lib/cart';
import { cartRules, totals as sumTotals } from '@/lib/pricing';
import { bookableDays, leadMinutesFor } from '@/lib/order';
import { money } from '@/lib/format';
import { shop, mapsHref } from '@/data/brand';
import { useFieldZone } from '@/lib/useFieldZone';
import { setField } from '@/lib/field';
import TLink from '@/components/chrome/TLink';
import { useScroll } from '@/components/chrome/Providers';
import styles from './Checkout.module.css';

function Field({ id, label, error, hint, children }) {
  return (
    <div className={styles.field} data-error={Boolean(error) || undefined}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <p className={styles.hint}>{hint}</p>}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

// a calm field behind the form, rather than whichever section was last on screen
const CALM = ['#FFD3BF', '#FFF1E6', '#FFB9C9'];

function slotPhrase(label, time) {
  if (!label) return `at ${time}`;
  const l = label.toLowerCase();
  return l === 'today' || l === 'tomorrow' ? `${l} at ${time}` : `on ${label} at ${time}`;
}

export default function Checkout() {
  const { lines, rawLines, hydrated, clear, setOpen } = useCart();
  const { scrollTo } = useScroll();
  const rules = cartRules(lines);
  const lead = leadMinutesFor(lines);
  const [fulfilment, setFulfilment] = useState('pickup');
  const [days, setDays] = useState(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '', address: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const summaryRef = useRef(null);
  const root = useRef(null);
  useFieldZone(root, CALM, { start: 'top 95%', end: 'bottom 55%' });
  // the route change resets the field after this mounts, so claim it a frame later
  useEffect(() => {
    const id = requestAnimationFrame(() => setField(CALM));
    return () => cancelAnimationFrame(id);
  }, []);
  const shell = (children) => (
    <div ref={root} data-field className={styles.page}>
      {children}
    </div>
  );
  const deliveryOff = rules.pickupOnly || !shop.delivery.available;

  // slots depend on the clock, so they are worked out in the browser after load
  useEffect(() => {
    if (!hydrated) return;
    const d = bookableDays(lead);
    setDays(d);
    setDate((cur) => (d.some((x) => x.date === cur) ? cur : d[0]?.date || ''));
  }, [hydrated, lead]);

  useEffect(() => {
    if (deliveryOff) setFulfilment('pickup');
  }, [deliveryOff]);

  const day = days?.find((d) => d.date === date);
  useEffect(() => {
    if (day && !day.slots.includes(time)) setTime(day.slots[0]);
  }, [day, time]);

  const sums = useMemo(() => sumTotals(lines, fulfilment), [lines, fulfilment]);
  const set = (k) => (e) => setCustomer((c) => ({ ...c, [k]: e.target.value }));
  const inputProps = (k) => ({
    id: k,
    value: customer[k],
    onChange: set(k),
    'aria-invalid': Boolean(errors[k]) || undefined,
    'aria-describedby': errors[k] ? `${k}-error` : undefined,
  });

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setErrors({});
    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines: rawLines.map(({ productId, options, qty }) => ({ productId, options, qty })),
          fulfilment,
          slot: { date, time },
          customer,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        const errs = data.errors || { form: 'The order could not be checked. Try again.' };
        setErrors(errs);
        // send focus to the first problem so keyboard and screen-reader users land on it
        requestAnimationFrame(() => {
          const first = ['name', 'phone', 'email', 'address'].find((k) => errs[k]);
          const target =
            errs.form || errs.lines || errs.fulfilment || errs.slot || !first ? summaryRef.current : document.getElementById(first);
          if (!target) return;
          target.focus({ preventScroll: true });
          scrollTo(target, { offset: -140, duration: 0.8 });
        });
        return;
      }
      setDone({ ...data, dayLabel: day?.label });
      clear();
      scrollTo(0, { immediate: true });
    } catch {
      setErrors({ form: 'The order could not be sent. Check your connection and try again.' });
      requestAnimationFrame(() => {
        summaryRef.current?.focus({ preventScroll: true });
        scrollTo(summaryRef.current, { offset: -140, duration: 0.8 });
      });
    } finally {
      setSending(false);
    }
  };

  if (done) {
    const o = done.order;
    return shell(
      <div className={`wrap ${styles.done}`}>
        <p className={styles.kicker}>Order {done.ref}</p>
        <h1 className={`${styles.title} display`}>Nearly there</h1>
        <p className={styles.lede}>
          Send the order to the shop on WhatsApp to confirm it. {o.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}{' '}
          {slotPhrase(done.dayLabel, o.slot.time)}.
        </p>
        <ul role="list" className={styles.doneLines}>
          {o.lines.map((l, i) => (
            <li key={i}>
              <span>
                {l.qty} × {l.name}
                {l.summary && <small>{l.summary}</small>}
              </span>
              <span>{money(l.total)}</span>
            </li>
          ))}
          {o.totals.delivery > 0 && (
            <li>
              <span>Delivery</span>
              <span>{money(o.totals.delivery)}</span>
            </li>
          )}
          <li className={styles.doneTotal}>
            <span>Total, paid {o.fulfilment === 'pickup' ? 'at pickup' : 'on delivery'}</span>
            <span>{money(o.totals.total)}</span>
          </li>
        </ul>
        <div className={styles.doneActions}>
          <a className="btn" href={done.whatsapp} target="_blank" rel="noreferrer">
            Send on WhatsApp
          </a>
          <TLink href="/" className="btn btn-ghost">
            Back to the shop
          </TLink>
        </div>
        <p className={styles.demo}>
          <span className="sample-tag">Demo</span> This concept site checks and prices the order. It does not store it or take
          payment.
        </p>
      </div>
    );
  }

  if (!hydrated) return shell(<p className={`wrap ${styles.loading}`}>Loading your bag…</p>);

  if (!lines.length) {
    return shell(
      <div className={`wrap ${styles.emptyState}`}>
        <h1 className={`${styles.title} display`}>Your bag is empty</h1>
        <p className={styles.lede}>Pick something from the menu, then come back here to choose a time.</p>
        <TLink href="/menu" className="btn">
          Browse the menu
        </TLink>
      </div>
    );
  }

  const topErrors = ['form', 'lines', 'fulfilment', 'slot'].filter((k) => errors[k]);
  const fieldErrors = ['name', 'phone', 'email', 'address'].filter((k) => errors[k]);

  return shell(
    <div className={`wrap ${styles.layout}`}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <h1 className={`${styles.title} display`}>Checkout</h1>

        <div ref={summaryRef} tabIndex={-1} className={styles.errorBox} role="alert" hidden={!topErrors.length && !fieldErrors.length}>
          {topErrors.map((k) => (
            <p key={k}>{errors[k]}</p>
          ))}
          {fieldErrors.length > 0 && !topErrors.length && <p>Check the highlighted details below.</p>}
        </div>

        <fieldset className={styles.block}>
          <legend className="display-tight">How would you like it?</legend>
          <div className={styles.options}>
            <label className={styles.option} data-checked={fulfilment === 'pickup'}>
              <input type="radio" name="fulfilment" value="pickup" checked={fulfilment === 'pickup'} onChange={() => setFulfilment('pickup')} />
              <strong>Pickup</strong>
              <span>
                At the counter, {shop.street}, {shop.city}.
              </span>
            </label>
            <label className={styles.option} data-checked={fulfilment === 'delivery'} data-disabled={deliveryOff}>
              <input
                type="radio"
                name="fulfilment"
                value="delivery"
                checked={fulfilment === 'delivery'}
                disabled={deliveryOff}
                onChange={() => setFulfilment('delivery')}
              />
              <strong>Delivery</strong>
              <span>
                {rules.pickupOnly
                  ? 'Cakes are pickup only.'
                  : `Within ${shop.delivery.radiusKm} km. ${money(shop.delivery.fee)}, free over ${money(shop.delivery.freeOver)}.`}
              </span>
            </label>
          </div>
          {fulfilment === 'pickup' && (
            <p className={styles.hint}>
              {shop.pickup.note}{' '}
              <a href={mapsHref()} target="_blank" rel="noreferrer">
                Open in Maps
              </a>
            </p>
          )}
        </fieldset>

        <fieldset className={styles.block}>
          <legend className="display-tight">When?</legend>
          {lead >= 24 * 60 && <p className={styles.hint}>Your bag has a cake, so the earliest times are {Math.round(lead / 60)} hours away.</p>}
          {days === null ? (
            <p className={styles.hint}>Finding times…</p>
          ) : days.length === 0 ? (
            <p className={styles.error}>No times are left in the next few days. Message the shop to arrange one.</p>
          ) : (
            <>
              <div className={styles.days} role="radiogroup" aria-label="Day">
                {days.map((d) => (
                  <label key={d.date} className={styles.day} data-checked={date === d.date}>
                    <input type="radio" name="day" value={d.date} checked={date === d.date} onChange={() => setDate(d.date)} />
                    {d.label}
                  </label>
                ))}
              </div>
              <Field id="time" label="Time">
                <select id="time" value={time} onChange={(e) => setTime(e.target.value)}>
                  {day?.slots.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
        </fieldset>

        <fieldset className={styles.block}>
          <legend className="display-tight">Your details</legend>
          <div className={styles.fields}>
            <Field id="name" label="Name" error={errors.name}>
              <input autoComplete="name" {...inputProps('name')} />
            </Field>
            <Field id="phone" label="Phone" error={errors.phone} hint="Only used if something about the order changes.">
              <input type="tel" autoComplete="tel" {...inputProps('phone')} />
            </Field>
            <Field id="email" label="Email (optional)" error={errors.email}>
              <input type="email" autoComplete="email" {...inputProps('email')} />
            </Field>
            {fulfilment === 'delivery' && (
              <Field id="address" label="Delivery address" error={errors.address}>
                <input autoComplete="street-address" {...inputProps('address')} />
              </Field>
            )}
            <Field id="notes" label="Notes for the counter (optional)">
              <textarea rows={3} {...inputProps('notes')} placeholder="Birthday candle, buzzer number…" />
            </Field>
          </div>
        </fieldset>

        <div className={styles.submitRow}>
          <button type="submit" className="btn" disabled={sending || !days?.length}>
            {sending ? 'Checking your order…' : `Place order, ${money(sums.total)}`}
          </button>
          <p className={styles.hint}>
            <span className="sample-tag">Demo</span> No payment is taken here. You pay {fulfilment === 'pickup' ? 'at pickup' : 'on delivery'}, after
            sending the order to the shop on WhatsApp.
          </p>
        </div>
      </form>

      <aside className={styles.summary} aria-label="Order summary">
        <div className={styles.summaryHead}>
          <h2 className="display-tight">Your order</h2>
          <button type="button" className={styles.edit} onClick={() => setOpen(true)}>
            Edit bag
          </button>
        </div>
        <ul role="list" className={styles.lines}>
          {lines.map((l) => (
            <li key={l.key}>
              <span className={styles.thumb}>
                <Image src={l.image} alt="" width={64} height={64} sizes="64px" />
              </span>
              <span className={styles.lineText}>
                <strong>
                  {l.qty} × {l.name}
                </strong>
                {l.summary && <small>{l.summary}</small>}
              </span>
              <span>{money(l.total)}</span>
            </li>
          ))}
        </ul>
        <dl className={styles.sums}>
          <div>
            <dt>Subtotal</dt>
            <dd>{money(sums.subtotal)}</dd>
          </div>
          {fulfilment === 'delivery' && (
            <div>
              <dt>Delivery</dt>
              <dd>{sums.delivery ? money(sums.delivery) : 'Free'}</dd>
            </div>
          )}
          <div className={styles.total}>
            <dt>Total</dt>
            <dd>{money(sums.total)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
