/**
 * Order rules shared by the checkout page and /api/order: which days and times can
 * be booked, and full validation of a submitted order. The server re-runs all of it
 * and re-prices every line, so nothing the browser sends is taken on trust.
 */
import { shop } from '@/data/brand';
import { resolveLine, totals, cartRules } from './pricing';
import { shopClock, hoursFor, toMinutes, toHHMM } from './hours';
import { money } from './format';

export const SLOT_STEP = 15;
export const DAYS_AHEAD = 10;
export const MAX_LINES = 30;

function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}
function weekdayOf(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
function dayDiff(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/** Minutes of notice needed for these lines (pickup lead time, or a cake's 48 hours). */
export function leadMinutesFor(resolvedLines) {
  const { leadTimeHours } = cartRules(resolvedLines);
  return Math.max(shop.pickup.leadMinutes, leadTimeHours * 60);
}

/** Bookable times on `dateStr`, at least `lead` minutes after `now` (shop clock). */
export function slotsFor(dateStr, lead, now = new Date()) {
  const clock = shopClock(now);
  const offsetDays = dayDiff(clock.date, dateStr);
  if (offsetDays < 0) return [];
  const h = hoursFor(weekdayOf(dateStr));
  if (!h) return [];
  const out = [];
  // last slot leaves 15 minutes before closing
  for (let m = toMinutes(h.open); m <= toMinutes(h.close) - SLOT_STEP; m += SLOT_STEP) {
    const ahead = offsetDays * 1440 + m - clock.minutes;
    if (ahead >= lead) out.push(toHHMM(m));
  }
  return out;
}

/** The next days that still have at least one slot, labelled for people. */
export function bookableDays(lead, now = new Date()) {
  const { date: today } = shopClock(now);
  const days = [];
  for (let i = 0; i < DAYS_AHEAD; i += 1) {
    const date = addDays(today, i);
    const slots = slotsFor(date, lead, now);
    if (!slots.length) continue;
    const [y, m, d] = date.split('-').map(Number);
    const pretty = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(y, m - 1, d)),
    );
    days.push({ date, label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : pretty, slots });
  }
  return days;
}

const PHONE = /^[+()\-\s\d]{7,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * Validate a whole order. Returns { ok: true, order } with server-side prices, or
 * { ok: false, errors } where errors maps a field name to a message people can act on.
 */
export function validateOrder(input, now = new Date()) {
  const errors = {};
  const rawLines = Array.isArray(input?.lines) ? input.lines.slice(0, MAX_LINES + 1) : [];
  if (!rawLines.length) errors.lines = 'Your bag is empty. Add something from the menu first.';
  if (rawLines.length > MAX_LINES) errors.lines = `Orders are limited to ${MAX_LINES} different items.`;

  const lines = [];
  for (const l of rawLines) {
    const r = resolveLine({ productId: l?.productId, options: l?.options, qty: l?.qty });
    if (!r.ok) {
      errors.lines = r.error;
      break;
    }
    lines.push(r);
  }

  const fulfilment = input?.fulfilment === 'delivery' ? 'delivery' : 'pickup';
  const rules = cartRules(lines);
  if (fulfilment === 'delivery' && !shop.delivery.available) errors.fulfilment = 'Delivery is not available right now.';
  if (fulfilment === 'delivery' && rules.pickupOnly) errors.fulfilment = 'Cakes are pickup only. Switch to pickup to continue.';

  const lead = leadMinutesFor(lines);
  const date = clean(input?.slot?.date, 10);
  const time = clean(input?.slot?.time, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    errors.slot = 'Choose a day and time.';
  } else if (!slotsFor(date, lead, now).includes(time)) {
    errors.slot =
      lead >= 24 * 60
        ? `That time is too soon. This order needs ${Math.round(lead / 60)} hours' notice.`
        : 'That time is no longer available. Pick another.';
  }

  const c = input?.customer || {};
  const customer = {
    name: clean(c.name, 80),
    phone: clean(c.phone, 24),
    email: clean(c.email, 120),
    address: clean(c.address, 200),
    notes: clean(c.notes, 400),
  };
  if (customer.name.length < 2) errors.name = 'Add the name for the order.';
  if (!PHONE.test(customer.phone)) errors.phone = 'Add a phone number we can call or message.';
  if (customer.email && !EMAIL.test(customer.email)) errors.email = 'That email address looks incomplete.';
  if (fulfilment === 'delivery' && customer.address.length < 6) errors.address = 'Add the delivery address.';

  if (Object.keys(errors).length) return { ok: false, errors };

  const sums = totals(lines, fulfilment);
  return {
    ok: true,
    order: {
      lines: lines.map(({ productId, name, summary, unitPrice, qty, total }) => ({ productId, name, summary, unitPrice, qty, total })),
      fulfilment,
      slot: { date, time },
      customer,
      totals: sums,
    },
  };
}

/** Plain-text summary used for the WhatsApp hand-off. */
export function orderText(order, ref) {
  const lines = order.lines.map((l) => `${l.qty} × ${l.name}${l.summary ? ` (${l.summary})` : ''}: ${money(l.total)}`);
  return [
    `Hi Mollo! Order ${ref}`,
    ...lines,
    order.totals.delivery ? `Delivery: ${money(order.totals.delivery)}` : null,
    `Total: ${money(order.totals.total)}`,
    `${order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}: ${order.slot.date} at ${order.slot.time}`,
    `Name: ${order.customer.name}, ${order.customer.phone}`,
    order.fulfilment === 'delivery' ? `Address: ${order.customer.address}` : null,
    order.customer.notes ? `Notes: ${order.customer.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}
