/**
 * Pricing and validation shared by the browser (cart UI) and the server (/api/order).
 * The server never trusts prices from the client: it re-resolves every line here.
 */
import { productById } from '@/data/menu';
import { flavourById } from '@/data/flavours';
import { shop } from '@/data/brand';

export const MAX_QTY = 20;

function groupChoice(group, id) {
  return group.choices.find((c) => c.id === id) || null;
}

/** How many flavours a product needs picked, given the current size selection. */
export function flavourCount(product) {
  return product.pick ? product.pick.count : 0;
}

export function defaultOptions(product) {
  const groups = {};
  for (const g of product.groups || []) groups[g.id] = g.kind === 'one' ? g.choices[0].id : [];
  const count = flavourCount(product);
  const flavours = count ? Array.from({ length: count }, (_, i) => Object.keys(flavourById)[i]) : [];
  return { groups, flavours };
}

/**
 * Resolve one cart line. Returns { ok: true, ... } with authoritative prices and a
 * readable summary, or { ok: false, error } describing the first problem found.
 */
export function resolveLine(line) {
  const product = productById[line?.productId];
  if (!product) return { ok: false, error: 'That item is no longer on the menu.' };

  const qty = Number(line.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    return { ok: false, error: `Quantity must be between 1 and ${MAX_QTY}.` };
  }

  const opts = line.options || {};
  const chosen = opts.groups || {};
  let unit = product.price || 0;
  const parts = [];

  for (const g of product.groups || []) {
    if (g.kind === 'one') {
      const c = groupChoice(g, chosen[g.id]);
      if (!c) return { ok: false, error: `${g.label}: pick one for ${product.name}.` };
      unit += c.price;
      parts.push(c.detail ? `${c.label} (${c.detail})` : c.label);
    } else {
      const ids = Array.isArray(chosen[g.id]) ? chosen[g.id] : [];
      if (new Set(ids).size !== ids.length) return { ok: false, error: `${g.label} can only be added once each.` };
      if (g.max && ids.length > g.max) return { ok: false, error: `Pick up to ${g.max} ${g.label.toLowerCase()}.` };
      for (const id of ids) {
        const c = groupChoice(g, id);
        if (!c) return { ok: false, error: `${g.label} option not recognised.` };
        unit += c.price;
        parts.push(`+ ${c.label}`);
      }
    }
  }

  const need = flavourCount(product);
  const picked = Array.isArray(opts.flavours) ? opts.flavours : [];
  if (need) {
    if (picked.length !== need || picked.some((id) => !flavourById[id])) {
      return { ok: false, error: `${product.pick.label} for ${product.name}.` };
    }
    parts.unshift(picked.map((id) => flavourById[id].short).join(' + '));
  }

  return {
    ok: true,
    productId: product.id,
    name: product.name,
    image: product.image,
    summary: parts.join(', '),
    unitPrice: round(unit),
    qty,
    total: round(unit * qty),
    pickupOnly: Boolean(product.pickupOnly),
    leadTimeHours: product.leadTimeHours || 0,
    options: { groups: chosen, flavours: need ? picked : [] },
  };
}

export function lineKey(productId, options) {
  return `${productId}::${JSON.stringify(options || {})}`;
}

/** Totals for a set of resolved lines and a fulfilment type ('pickup' | 'delivery'). */
export function totals(resolvedLines, fulfilment = 'pickup') {
  const subtotal = round(resolvedLines.reduce((s, l) => s + l.total, 0));
  let delivery = 0;
  if (fulfilment === 'delivery' && subtotal > 0 && subtotal < shop.delivery.freeOver) delivery = shop.delivery.fee;
  return { subtotal, delivery, total: round(subtotal + delivery) };
}

export function cartRules(resolvedLines) {
  const pickupOnly = resolvedLines.some((l) => l.pickupOnly);
  const leadTimeHours = Math.max(0, ...resolvedLines.map((l) => l.leadTimeHours));
  return { pickupOnly, leadTimeHours };
}

function round(n) {
  return Math.round(n * 100) / 100;
}

/** Lowest possible unit price for a product (cheapest choice in every required group). */
export function fromPrice(product) {
  let p = product.price || 0;
  for (const g of product.groups || []) {
    if (g.kind === 'one') p += Math.min(...g.choices.map((c) => c.price));
  }
  return round(p);
}
