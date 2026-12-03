import { currency } from '@/data/brand';

const moneyFmt = new Intl.NumberFormat(currency.locale, { style: 'currency', currency: currency.code });

export function money(value) {
  return moneyFmt.format(Math.round(value * 100) / 100);
}

export function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
