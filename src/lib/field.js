/**
 * Shared state between page sections and the WebGL cream field.
 * Sections call setField(palette) when a flavour comes into view; the field
 * eases toward the new colours on its own frame loop (no React re-renders).
 */
import { restingField } from '@/data/flavours';

export function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const fieldState = {
  target: restingField.map(hexToRgb),
  // 0..1 — how agitated the swirl is (rises briefly when the palette changes)
  stir: 0,
};

const listeners = new Set();

export function setField(palette) {
  const next = palette.map(hexToRgb);
  const same = next.every((c, i) => c.every((v, j) => Math.abs(v - fieldState.target[i][j]) < 1e-3));
  if (same) return;
  fieldState.target = next;
  fieldState.stir = 1;
  listeners.forEach((fn) => fn(palette));
}

export function resetField() {
  setField(restingField);
}

export function onFieldChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
