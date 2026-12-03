'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { lineKey, resolveLine, totals } from './pricing';

const STORAGE_KEY = 'mollo-cart-v1';
const CartContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'hydrate':
      return { ...state, lines: action.lines, hydrated: true };
    case 'add': {
      const key = lineKey(action.productId, action.options);
      const existing = state.lines.find((l) => l.key === key);
      const lines = existing
        ? state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(20, l.qty + action.qty) } : l))
        : [...state.lines, { key, productId: action.productId, options: action.options, qty: action.qty }];
      return { ...state, lines, open: true, lastAdded: key };
    }
    case 'qty':
      return {
        ...state,
        lines: state.lines
          .map((l) => (l.key === action.key ? { ...l, qty: Math.max(0, Math.min(20, action.qty)) } : l))
          .filter((l) => l.qty > 0),
      };
    case 'remove':
      return { ...state, lines: state.lines.filter((l) => l.key !== action.key) };
    case 'clear':
      return { ...state, lines: [] };
    case 'open':
      return { ...state, open: action.open };
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { lines: [], open: false, hydrated: false, lastAdded: null });

  useEffect(() => {
    let lines = [];
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      // drop anything the menu no longer recognises
      lines = Array.isArray(raw) ? raw.filter((l) => resolveLine(l).ok) : [];
    } catch {
      lines = [];
    }
    dispatch({ type: 'hydrate', lines });
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.lines));
    } catch {
      /* storage full or disabled: the cart still works for this visit */
    }
  }, [state.lines, state.hydrated]);

  const resolved = useMemo(
    () => state.lines.map((l) => ({ ...resolveLine(l), key: l.key })).filter((l) => l.ok),
    [state.lines],
  );

  const add = useCallback((productId, options, qty = 1) => dispatch({ type: 'add', productId, options, qty }), []);
  const setQty = useCallback((key, qty) => dispatch({ type: 'qty', key, qty }), []);
  const remove = useCallback((key) => dispatch({ type: 'remove', key }), []);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);
  const setOpen = useCallback((open) => dispatch({ type: 'open', open }), []);

  const value = useMemo(
    () => ({
      lines: resolved,
      rawLines: state.lines,
      count: resolved.reduce((n, l) => n + l.qty, 0),
      totals: totals(resolved, 'pickup'),
      open: state.open,
      hydrated: state.hydrated,
      lastAdded: state.lastAdded,
      add,
      setQty,
      remove,
      clear,
      setOpen,
    }),
    [resolved, state.lines, state.open, state.hydrated, state.lastAdded, add, setQty, remove, clear, setOpen],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
