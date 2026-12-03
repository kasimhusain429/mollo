/**
 * SAMPLE — frequently asked questions. Answers are assembled from brand.js, flavours.js
 * and menu.js, so changing a detail there updates it here.
 */
import { shop } from '@/data/brand';
import { flavours } from '@/data/flavours';
import { categories } from '@/data/menu';
import { money } from '@/lib/format';

const vegan = flavours.filter((f) => f.dietary.includes('Vegan')).map((f) => f.name);
const pintBlurb = categories.find((c) => c.id === 'pints')?.blurb ?? '';
const weekday = shop.hours.find((h) => h.day === 1);
const saturday = shop.hours.find((h) => h.day === 6);
const sunday = shop.hours.find((h) => h.day === 0);

export const FAQS = [
  {
    q: 'Can I order ahead and pick up?',
    a: `Yes. Build your order on the menu page and choose a pickup time at least ${shop.pickup.leadMinutes} minutes away. ${shop.pickup.note}`,
  },
  {
    q: 'Do you deliver?',
    a: `Within ${shop.delivery.radiusKm} km of the shop. Delivery is ${money(shop.delivery.fee)}, and free on orders over ${money(shop.delivery.freeOver)}. ${shop.delivery.note}`,
  },
  {
    q: 'Which flavours are vegan?',
    a: vegan.length
      ? `${vegan.join(' and ')} ${vegan.length > 1 ? 'are' : 'is'} vegan. Every flavour lists its dietary notes on the menu.`
      : 'Each flavour lists its dietary notes on the menu.',
  },
  {
    q: 'I have an allergy. What should I know?',
    a: 'Every flavour lists its allergens on the menu and in the flavour cards. If an allergy is severe, message us before you order and we will talk you through it.',
  },
  {
    q: 'How far ahead do I order a cake?',
    a: 'Cakes need 48 hours, and they are pickup only. Checkout will only offer times that give us enough notice.',
  },
  {
    q: 'How big is a pint?',
    a: pintBlurb,
  },
  {
    q: 'Can I mix flavours?',
    a: 'Yes. Doubles and triples take any mix, and the two-flavour waffle cone is built for exactly that.',
  },
  {
    q: 'When are you open?',
    a: `Weekdays from ${weekday.open} to ${weekday.close}, later on Fridays and Saturdays (until ${saturday.close}), and Sundays from ${sunday.open} to ${sunday.close}.`,
  },
];
