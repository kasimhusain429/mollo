import { shop } from '@/data/brand';

/**
 * All shop times are read on the shop's own clock (shop.timeZone), so a visitor in
 * another zone, and the server, see the same open/closed state and order slots.
 */

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const toHHMM = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/** { date: 'YYYY-MM-DD', minutes: since midnight, weekday: 0-6 } for `date` on the shop's clock. */
export function shopClock(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: shop.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    minutes: (Number(p.hour) % 24) * 60 + Number(p.minute),
    weekday: DAY_NAMES.indexOf(p.weekday),
  };
}

export function hoursFor(weekday) {
  return shop.hours.find((h) => h.day === weekday) || null;
}

/** True when the shop is open at `date`. */
export function isOpenAt(date = new Date()) {
  const { weekday, minutes } = shopClock(date);
  const h = hoursFor(weekday);
  return Boolean(h) && minutes >= toMinutes(h.open) && minutes < toMinutes(h.close);
}

/** Short human status, e.g. "Open until 22:00" or "Opens Saturday at 11:00". */
export function openStatus(now = new Date()) {
  const { weekday, minutes } = shopClock(now);
  const today = hoursFor(weekday);
  if (today && minutes >= toMinutes(today.open) && minutes < toMinutes(today.close)) {
    return { open: true, text: `Open until ${today.close}` };
  }
  if (today && minutes < toMinutes(today.open)) return { open: false, text: `Opens today at ${today.open}` };
  for (let i = 1; i <= 7; i += 1) {
    const h = hoursFor((weekday + i) % 7);
    if (h) return { open: false, text: `Opens ${i === 1 ? 'tomorrow' : h.label} at ${h.open}` };
  }
  return { open: false, text: 'Closed' };
}
