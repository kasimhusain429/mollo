/**
 * SAMPLE — Mollo menu and prices (USD). Prices, sizes and lead times are placeholder
 * values for the concept; the server re-prices every order from this file, so this is
 * the single place to edit when real prices exist.
 */
import { flavours, flavourById } from './flavours';
import { photos } from './photos';

export const categories = [
  { id: 'scoops', label: 'Scoops', blurb: 'Cup or cone, one to three scoops.' },
  { id: 'cones', label: 'Cones', blurb: 'Mix two flavours on a fresh waffle cone.' },
  { id: 'pints', label: 'Pints', blurb: 'Hand-packed to take home. 473 ml.' },
  { id: 'shakes', label: 'Shakes', blurb: 'Thick enough for a spoon.' },
  { id: 'sundaes', label: 'Sundaes', blurb: 'Built to order at the counter.' },
  { id: 'cakes', label: 'Cakes', blurb: 'Order 48 hours ahead for pickup.' },
];

const SIZES = {
  id: 'size',
  label: 'Size',
  kind: 'one',
  choices: [
    { id: 'single', label: 'Single', detail: '1 scoop', price: 5.5, scoops: 1 },
    { id: 'double', label: 'Double', detail: '2 scoops', price: 8.5, scoops: 2 },
    { id: 'triple', label: 'Triple', detail: '3 scoops', price: 11, scoops: 3 },
  ],
};

const VESSEL = {
  id: 'vessel',
  label: 'Served in',
  kind: 'one',
  choices: [
    { id: 'cup', label: 'Cup', price: 0 },
    { id: 'waffle', label: 'Waffle cone', price: 0.75 },
    { id: 'dipped', label: 'Chocolate-dipped cone', price: 1.5 },
  ],
};

const TOPPINGS = {
  id: 'toppings',
  label: 'Toppings',
  kind: 'many',
  max: 3,
  choices: [
    { id: 'fudge', label: 'Hot fudge', price: 1 },
    { id: 'caramel', label: 'Salted caramel sauce', price: 1 },
    { id: 'pistachio', label: 'Toasted pistachios', price: 1.5, allergens: ['Tree nuts'] },
    { id: 'crumble', label: 'Waffle crumble', price: 1, allergens: ['Gluten', 'Egg'] },
    { id: 'berries', label: 'Fresh berries', price: 1.5 },
    { id: 'cream', label: 'Whipped cream', price: 0.75 },
  ],
};

const SHAKE_SIZE = {
  id: 'size',
  label: 'Size',
  kind: 'one',
  choices: [
    { id: 'regular', label: 'Regular', detail: '350 ml', price: 8 },
    { id: 'large', label: 'Large', detail: '500 ml', price: 10 },
  ],
};

const scoopProducts = flavours.map((f) => ({
  id: `scoop-${f.id}`,
  category: 'scoops',
  name: f.name,
  description: f.description,
  image: f.image,
  imageKind: 'render',
  flavour: f.id,
  field: f.field,
  groups: [SIZES, VESSEL, TOPPINGS],
  allergens: f.allergens,
  dietary: f.dietary,
  bestseller: ['strawberry', 'pistachio', 'chocolate'].includes(f.id),
}));

const pintProducts = flavours.map((f) => ({
  id: `pint-${f.id}`,
  category: 'pints',
  name: `${f.short} pint`,
  description: `${f.note}. Hand-packed the morning you collect it.`,
  image: f.image,
  imageKind: 'render',
  presentation: 'pint',
  flavour: f.id,
  field: f.field,
  price: 12,
  allergens: f.allergens,
  dietary: f.dietary,
}));

/** Seasonal drop shown on the home page (SAMPLE). */
export const seasonal = {
  id: 'fig',
  name: 'Fig & Honey Mascarpone',
  window: 'Until the figs run out',
  description:
    'Late-summer figs roasted with honey and folded through mascarpone ice cream. A short run, churned in small trays.',
  image: '/renders/scoop-fig.webp',
  productId: 'scoop-fig',
  field: ['#C98FA5', '#F0D7DF', '#7E3F5A'],
};

const seasonalProduct = {
  id: 'scoop-fig',
  category: 'scoops',
  name: seasonal.name,
  description: seasonal.description,
  image: seasonal.image,
  imageKind: 'render',
  field: seasonal.field,
  groups: [
    { ...SIZES, choices: SIZES.choices.map((c) => ({ ...c, price: c.price + 0.5 })) },
    VESSEL,
    TOPPINGS,
  ],
  allergens: ['Milk'],
  dietary: ['Vegetarian', 'Gluten-free'],
  seasonal: true,
};

export const products = [
  ...scoopProducts,
  seasonalProduct,
  {
    id: 'cone-mix',
    category: 'cones',
    name: 'Two-flavour waffle cone',
    description: 'Any two flavours stacked on a cone pressed that morning. Pistachio under strawberry is the house order.',
    image: '/renders/cone-double.webp',
    imageKind: 'render',
    field: ['#FFC9D4', '#E6F0C8', '#F2A65A'],
    price: 9,
    pick: { count: 2, label: 'Choose two flavours' },
    groups: [TOPPINGS],
    allergens: ['Milk', 'Gluten', 'Egg'],
    bestseller: true,
  },
  {
    id: 'cone-dipped',
    category: 'cones',
    name: 'Dipped cone, single scoop',
    description: 'A waffle cone dipped in dark chocolate and rolled in crumble, with one scoop of your choice.',
    image: '/renders/cone-double.webp',
    imageKind: 'render',
    field: ['#C39276', '#F8D9AE', '#8A5640'],
    price: 7.5,
    pick: { count: 1, label: 'Choose a flavour' },
    allergens: ['Milk', 'Gluten', 'Egg', 'Soy'],
  },
  ...pintProducts,
  {
    id: 'shake-thick',
    category: 'shakes',
    name: 'Thick shake',
    description: 'Any flavour blended with whole milk until it barely moves. Mango makes a dairy-free version with oat milk.',
    image: photos.strawberryShake.src,
    imageAlt: photos.strawberryShake.alt,
    imageKind: 'photo',
    field: ['#FFC2CF', '#FFE6EC', '#FF8FA9'],
    pick: { count: 1, label: 'Choose a flavour' },
    groups: [SHAKE_SIZE],
    allergens: ['Milk'],
    bestseller: true,
  },
  {
    id: 'shake-malted',
    category: 'shakes',
    name: 'Malted chocolate shake',
    description: 'Dark chocolate ice cream, malted milk powder and a cap of whipped cream.',
    image: photos.chocolateShake.src,
    imageAlt: photos.chocolateShake.alt,
    imageKind: 'photo',
    field: ['#C39276', '#F2E1D6', '#8A5640'],
    groups: [SHAKE_SIZE],
    allergens: ['Milk', 'Gluten', 'Soy'],
  },
  {
    id: 'shake-vanilla',
    category: 'shakes',
    name: 'Vanilla bean float shake',
    description: 'Vanilla bean shake with a scoop floating on top and whipped cream.',
    image: photos.vanillaShake.src,
    imageAlt: photos.vanillaShake.alt,
    imageKind: 'photo',
    field: ['#FFF5DC', '#FFD0DA', '#F6E2B0'],
    groups: [SHAKE_SIZE],
    allergens: ['Milk', 'Egg'],
  },
  {
    id: 'sundae-fudge',
    category: 'sundaes',
    name: 'Hot fudge sundae',
    description: 'Vanilla bean and dark chocolate, hot fudge poured at the counter, toasted pistachios and a cherry.',
    image: photos.fudgeSundae.src,
    imageAlt: photos.fudgeSundae.alt,
    imageKind: 'photo',
    field: ['#C39276', '#FFF5DC', '#8A5640'],
    price: 10.5,
    allergens: ['Milk', 'Egg', 'Tree nuts', 'Soy'],
    bestseller: true,
  },
  {
    id: 'sundae-shortcake',
    category: 'sundaes',
    name: 'Strawberry shortcake sundae',
    description: 'Strawberry buttermilk over shortcake crumbs, macerated berries and a spoon of cream.',
    image: photos.strawberrySundae.src,
    imageAlt: photos.strawberrySundae.alt,
    imageKind: 'photo',
    field: ['#FF8FA9', '#FFD0DA', '#F2546E'],
    price: 11,
    allergens: ['Milk', 'Gluten', 'Egg'],
  },
  {
    id: 'sundae-coupe',
    category: 'sundaes',
    name: 'Vanilla & berry coupe',
    description: 'Two scoops of vanilla bean with a warm berry compote and waffle crumble.',
    image: photos.berryCoupe.src,
    imageAlt: photos.berryCoupe.alt,
    imageKind: 'photo',
    field: ['#F6E2B0', '#FFF5DC', '#BBA6EA'],
    price: 9.5,
    allergens: ['Milk', 'Egg', 'Gluten'],
  },
  {
    id: 'cake-tutti',
    category: 'cakes',
    name: 'Tutti-frutti slice cake',
    description: 'Strawberry, pistachio and mango layered on a biscuit base. Serves 8.',
    image: photos.sliceCake.src,
    imageAlt: photos.sliceCake.alt,
    imageKind: 'photo',
    field: ['#FFD0DA', '#E6F0C8', '#FFE6A0'],
    price: 48,
    leadTimeHours: 48,
    pickupOnly: true,
    allergens: ['Milk', 'Gluten', 'Egg', 'Tree nuts'],
  },
  {
    id: 'cake-crunch',
    category: 'cakes',
    name: 'Dark chocolate crunch cake',
    description: 'Dark chocolate and burnt caramel over a feuilletine crunch, glazed. Serves 8.',
    image: photos.crunchCake.src,
    imageAlt: photos.crunchCake.alt,
    imageKind: 'photo',
    field: ['#8A5640', '#EDA862', '#4E2C1F'],
    price: 44,
    leadTimeHours: 48,
    pickupOnly: true,
    allergens: ['Milk', 'Gluten', 'Egg', 'Soy'],
  },
];

export const productById = Object.fromEntries(products.map((p) => [p.id, p]));

export { flavourById };
