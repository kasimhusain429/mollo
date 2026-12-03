/**
 * Mollo is a concept brand. Everything marked SAMPLE below is placeholder content
 * written for this design — replace it with the real business details before launch.
 */

export const SAMPLE_NOTICE =
  'Mollo is a concept brand. Menu, prices, address, hours and contact details are sample content.';

export const brand = {
  name: 'Mollo',
  legalName: 'Mollo Creamery',
  tagline: 'Slow-churned ice cream',
  description:
    'Small-batch ice cream churned every morning: real fruit, whole milk, nothing to hide. Scoops, pints, shakes and cakes to take away or enjoy at the counter.',
};

// SAMPLE — shop details
export const shop = {
  sample: true,
  street: '12 Orchard Row',
  city: 'Your City',
  postcode: '00000',
  phone: '+1 (555) 010-0142',
  phoneHref: 'tel:+15550100142',
  whatsapp: '15550100142',
  email: 'hello@mollo.example',
  instagram: 'https://instagram.com/',
  tiktok: 'https://tiktok.com/',
  // the shop's clock: opening hours, open/closed status and order slots all use it
  timeZone: 'America/New_York',
  // 0 = Sunday … 6 = Saturday; times are 24h "HH:MM" in the shop's local time
  hours: [
    { day: 1, label: 'Monday', open: '12:00', close: '22:00' },
    { day: 2, label: 'Tuesday', open: '12:00', close: '22:00' },
    { day: 3, label: 'Wednesday', open: '12:00', close: '22:00' },
    { day: 4, label: 'Thursday', open: '12:00', close: '22:00' },
    { day: 5, label: 'Friday', open: '12:00', close: '23:30' },
    { day: 6, label: 'Saturday', open: '11:00', close: '23:30' },
    { day: 0, label: 'Sunday', open: '12:00', close: '21:00' },
  ],
  pickup: { leadMinutes: 15, note: 'Orders are packed in insulated bags and held for 20 minutes.' },
  delivery: { available: true, radiusKm: 4, fee: 3.5, freeOver: 40, note: 'Delivered frozen within 4 km.' },
};

export const currency = { code: 'USD', locale: 'en-US' };

export function mapsHref() {
  const q = `${shop.street}, ${shop.city}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function whatsappHref(text = '') {
  return `https://wa.me/${shop.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
