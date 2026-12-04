'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { products, productById, categories } from '@/data/menu';
import { fromPrice } from '@/lib/pricing';
import { money } from '@/lib/format';
import ProductImage from '@/components/ui/ProductImage';
import ProductSheet from './ProductSheet';
import styles from './MenuBrowser.module.css';

const DIETS = ['Vegan', 'Gluten-free'];
const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'low', label: 'Price, low to high' },
  { id: 'high', label: 'Price, high to low' },
];

function matches(p, q) {
  if (!q) return true;
  const hay = `${p.name} ${p.description} ${(p.dietary || []).join(' ')}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
}

/** The full menu: category tabs, search, dietary filters, sort, and a product sheet per item. */
export default function MenuBrowser() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const resultsRef = useRef(null);
  const urlCat = params.get('category') || 'all';
  const [cat, setCat] = useState(urlCat);
  const [query, setQuery] = useState('');
  const [diets, setDiets] = useState([]);
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    if (params.get('category')) setCat(params.get('category'));
  }, [params]);

  const itemId = params.get('item');
  const open = itemId ? productById[itemId] : null;

  const openItem = useCallback(
    (id) => router.replace(`${pathname}?item=${encodeURIComponent(id)}`, { scroll: false }),
    [router, pathname],
  );
  const closeItem = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);

  const list = useMemo(() => {
    let out = products.filter((p) => (cat === 'all' || p.category === cat) && matches(p, query.trim()));
    if (diets.length) out = out.filter((p) => diets.every((d) => p.dietary?.includes(d)));
    if (sort !== 'featured') {
      out = [...out].sort((a, b) => (sort === 'low' ? fromPrice(a) - fromPrice(b) : fromPrice(b) - fromPrice(a)));
    }
    return out;
  }, [cat, query, diets, sort]);

  // grouped by category unless a sort or a single category flattens it
  const groups = useMemo(() => {
    if (sort !== 'featured') return [{ id: 'all', label: 'Results', blurb: '', items: list }];
    return categories
      .map((c) => ({ ...c, items: list.filter((p) => p.category === c.id) }))
      .filter((g) => g.items.length);
  }, [list, sort]);

  const toggleDiet = (d) => setDiets((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  const reset = () => {
    setCat('all');
    setQuery('');
    setDiets([]);
    setSort('featured');
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray('[data-menu-card]');
        if (!cards.length) return;
        gsap.set(cards, { y: 18, autoAlpha: 0 });
        ScrollTrigger.batch(cards, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, { y: 0, autoAlpha: 1, stagger: 0.04, duration: 0.5, ease: 'power3.out', overwrite: true }),
        });
      });
      return () => mm.revert();
    },
    { scope: resultsRef, dependencies: [cat, query, diets.join(','), sort] },
  );

  return (
    <>
      <div className={styles.toolbar}>
        <div className={`wrap ${styles.toolbarInner}`}>
          <div className={styles.tabs} role="tablist" aria-label="Categories">
            {[{ id: 'all', label: 'Everything' }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={cat === c.id}
                className={styles.tab}
                onClick={() => setCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className={styles.controls}>
            <label className={styles.search}>
              <span className="sr-only">Search the menu</span>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search flavours, shakes…" />
            </label>
            {DIETS.map((d) => (
              <button key={d} type="button" className={styles.diet} aria-pressed={diets.includes(d)} onClick={() => toggleDiet(d)}>
                {d}
              </button>
            ))}
            <label className={styles.sort}>
              <span className="sr-only">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div ref={resultsRef} className={`wrap ${styles.results}`} aria-live="polite">
        {groups.length === 0 ? (
          <div className={styles.empty}>
            <p className="display-tight">Nothing matches that.</p>
            <p className="muted">
              {query ? `No item mentions “${query}”` : 'No item fits every filter'}. Clear the filters to see the whole menu.
            </p>
            <button type="button" className="btn" onClick={reset}>
              Clear filters
            </button>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.id} className={styles.group} aria-labelledby={`cat-${g.id}`}>
              <header className={styles.groupHead}>
                <h2 id={`cat-${g.id}`} className={`${styles.groupTitle} display`}>
                  {g.label}
                </h2>
                {g.blurb && <p className="muted">{g.blurb}</p>}
              </header>
              <ul role="list" className={styles.grid}>
                {g.items.map((p) => (
                  <li key={p.id} data-menu-card>
                    <button type="button" className={styles.card} onClick={() => openItem(p.id)}>
                      <ProductImage product={p} sizes="(max-width: 600px) 50vw, (max-width: 1100px) 33vw, 22vw" className={styles.img} />
                      <span className={styles.cardBody}>
                        <span className={styles.nameRow}>
                          <span className={styles.name}>{p.name}</span>
                          <span className={styles.price}>
                            {p.groups?.length ? 'from ' : ''}
                            {money(fromPrice(p))}
                          </span>
                        </span>
                        <span className={styles.desc}>{p.description}</span>
                        <span className={styles.badges}>
                          {p.seasonal && <span className={styles.badge}>Seasonal</span>}
                          {p.bestseller && <span className={styles.badge}>Bestseller</span>}
                          {p.dietary?.includes('Vegan') && <span className={styles.badge}>Vegan</span>}
                          {p.leadTimeHours > 0 && <span className={styles.badge}>Order {p.leadTimeHours}h ahead</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      {open && <ProductSheet key={open.id} product={open} onClose={closeItem} />}
    </>
  );
}
