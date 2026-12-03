import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { validateOrder, orderText } from '@/lib/order';
import { whatsappHref } from '@/data/brand';

const MAX_BODY = 32 * 1024;

/**
 * Accepts an order, validates and re-prices it on the server, and returns a
 * reference plus a WhatsApp link that carries the order to the shop.
 *
 * This concept build does not store orders or take payment: wire a database or
 * POS integration in here before going live.
 */
export async function POST(request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) {
    return NextResponse.json({ ok: false, errors: { form: 'That order is too large to send.' } }, { status: 413 });
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, errors: { form: 'The order could not be read. Refresh and try again.' } }, { status: 400 });
  }

  const result = validateOrder(body);
  if (!result.ok) return NextResponse.json(result, { status: 422 });

  const ref = `M-${randomBytes(3).toString('hex').toUpperCase()}`;
  const text = orderText(result.order, ref);
  return NextResponse.json({ ok: true, ref, order: result.order, whatsapp: whatsappHref(text) });
}

export function GET() {
  return NextResponse.json({ ok: false, errors: { form: 'Send orders with POST.' } }, { status: 405 });
}
