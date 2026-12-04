'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { CartProvider } from '@/lib/cart';
import { prefersReducedMotion } from '@/components/gl/gl';
import { resetField } from '@/lib/field';
import Curtain from './Curtain';

const ScrollCtx = createContext({ lenis: null, scrollTo: () => {}, stop: () => {}, start: () => {} });
const NavCtx = createContext({ navigate: () => {} });

export const useScroll = () => useContext(ScrollCtx);
export const useNavigate = () => useContext(NavCtx);

function useSmoothScroll() {
  const [lenis, setLenis] = useState(null);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const instance = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
    instance.on('scroll', ScrollTrigger.update);
    const tick = (t) => instance.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    setLenis(instance);
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  return lenis;
}

export default function Providers({ children }) {
  const lenis = useSmoothScroll();
  const router = useRouter();
  const pathname = usePathname();
  const curtainRef = useRef(null);
  const pending = useRef(null);

  const scrollTo = useCallback(
    (target, opts = {}) => {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (lenis) lenis.scrollTo(el ?? target, { offset: -12, duration: 1.3, ...opts });
      else if (el?.scrollIntoView) el.scrollIntoView({ behavior: opts.immediate ? 'auto' : 'smooth' });
      else window.scrollTo(0, typeof target === 'number' ? target : 0);
    },
    [lenis],
  );

  const locks = useRef(new Set());
  const syncLocks = useCallback(() => {
    const locked = locks.current.size > 0;
    if (locked) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenis?.start();
      document.body.style.overflow = '';
    }
  }, [lenis]);

  useEffect(() => {
    syncLocks();
  }, [syncLocks]);

  const scroll = useMemo(
    () => ({
      lenis,
      scrollTo,
      stop: (id = 'default') => {
        locks.current.add(id);
        syncLocks();
      },
      start: (id = 'default') => {
        locks.current.delete(id);
        syncLocks();
      },
    }),
    [lenis, scrollTo, syncLocks],
  );

  // page transitions: cover with the curtain, swap the route, then lift it
  const navigate = useCallback(
    async (href) => {
      const [pathPart, hash] = href.split('#');
      const cleanPath = pathPart.split('?')[0] || pathname;
      if (cleanPath === pathname) {
        if (pathPart !== pathname && pathPart.includes('?')) {
          router.push(href, { scroll: false });
          return;
        }
        if (hash) scrollTo(`#${hash}`);
        else scrollTo(0);
        return;
      }
      if (pending.current) return;
      pending.current = href;
      await curtainRef.current?.cover();
      router.push(href);
      // safety fallback in case a redirect lands back on the same pathname
      window.setTimeout(() => {
        if (pending.current === href) {
          pending.current = null;
          curtainRef.current?.reveal();
        }
      }, 2500);
    },
    [pathname, router, scrollTo],
  );

  useEffect(() => {
    // new route rendered: reset scroll, refresh triggers, reveal
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
    resetField();
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (hash) scrollTo(hash, { immediate: true });
    });
    if (pending.current) {
      pending.current = null;
      curtainRef.current?.reveal();
    }
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const nav = useMemo(() => ({ navigate }), [navigate]);

  return (
    <ScrollCtx.Provider value={scroll}>
      <NavCtx.Provider value={nav}>
        <CartProvider>
          {children}
          <Curtain ref={curtainRef} />
        </CartProvider>
      </NavCtx.Provider>
    </ScrollCtx.Provider>
  );
}
