# Mollo: slow-churned ice cream

A concept website for an independent ice cream shop: an immersive home page, a full menu with product options, a bag, checkout with pickup or delivery slots, and a visit section.

Built with Next.js 15 (App Router), React 19, GSAP (ScrollTrigger, SplitText), Lenis smooth scrolling and two hand-written WebGL shaders. The product renders were made in Blender.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Mollo is a concept brand

Everything about the business is **sample content**: the name, menu, prices, ingredients, address, phone, WhatsApp number, email, hours and time zone. The site says so wherever it matters, with a "Sample" tag. Before using it for a real shop, replace the data files:

| File | What it holds |
| --- | --- |
| `src/data/brand.js` | Shop name, address, phone, WhatsApp, email, socials, opening hours, `timeZone`, pickup lead time, delivery radius and fees, and the sample notice |
| `src/data/flavours.js` | The eight flavours plus the seasonal one: names, notes, descriptions, ingredients, allergens, dietary tags and colours |
| `src/data/menu.js` | Categories and products: prices, option groups (size, cone, toppings), flavour picks, lead times, pickup-only items |
| `src/data/faq.js` | FAQ answers, built from the data above so they stay in step |
| `src/data/photos.js` | Photography (Unsplash, credited in the footer) |

Opening hours, the open/closed chip, today's highlight and the bookable order slots all use the shop clock in `shop.timeZone`, not the visitor's clock.

## Ordering

- Cart lines are stored in `localStorage` as product ids and chosen options only. Prices are always recalculated from `src/data/menu.js` by `src/lib/pricing.js`.
- `POST /api/order` (`src/app/api/order/route.js`) re-prices every line and validates the order with `src/lib/order.js`: the slot must fall inside opening hours with enough notice (cakes need 48 hours), cakes are pickup only, and so on. It returns an order reference and a WhatsApp link with the order text.
- **No order is stored and no payment is taken.** The checkout says this, and the customer sends the order to the shop on WhatsApp. To take real orders, connect the route to a database, POS or payment provider.

## Structure

```
src/app/                 routes: / (home), /menu, /checkout, /api/order
src/components/chrome/   header, footer, cart drawer, page-transition curtain, preloader, providers (Lenis, navigation)
src/components/home/     home page sections
src/components/menu/     menu browser and product sheet
src/components/checkout/ checkout form and confirmation
src/components/gl/       WebGL: CreamField (background), MeltWordmark (hero logo)
src/lib/                 pricing, order rules, shop hours, cart state, GSAP setup, field colour state
```

`?item=<product-id>` on `/menu` opens that product's sheet directly, for example `/menu?item=cone-mix`.

## 3D renders

The scoops, cone and ingredients in `public/renders/` are Blender renders made by the scripts in `design/blender/`:

```bash
blender -b --factory-startup -P design/blender/render_all.py -- only=scoop-strawberry,cone
node scripts/optimize-renders.mjs
```

The first command writes transparent PNGs to `design/renders/`. Keys are `scoop-<flavour>`, `cone` and `ingredient-<name>`; leave out `only=` to render everything. The second trims, resizes and converts them to WebP in `public/renders/`, and updates `src/data/renders.json` with their sizes. It uses `sharp`, which is installed with Next.js.

## Accessibility and motion

- Animations respect `prefers-reduced-motion`. The WebGL field falls back to a CSS gradient when WebGL is unavailable.
- The hero wordmark keeps a real `<h1>` for screen readers.
- The bag drawer and product sheet trap focus and close with Escape.
- Checkout errors move focus to the first problem.
