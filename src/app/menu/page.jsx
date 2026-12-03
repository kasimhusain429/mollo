import { Suspense } from 'react';
import { shop } from '@/data/brand';
import { money } from '@/lib/format';
import MenuBrowser from '@/components/menu/MenuBrowser';
import styles from './menu.module.css';

export const metadata = {
  title: 'Menu',
  description: 'Scoops, cones, pints, shakes, sundaes and cakes. Order ahead for pickup or delivery.',
};

export default function MenuPage() {
  return (
    <>
      <section className={styles.intro} data-field>
        <div className="wrap">
          <h1 className={`${styles.title} display`}>The menu</h1>
          <p className={styles.lede}>
            Order ahead and collect in about {shop.pickup.leadMinutes} minutes, or have it delivered within{' '}
            {shop.delivery.radiusKm} km (free over {money(shop.delivery.freeOver)}).
          </p>
          <span className="sample-tag">Sample menu and prices</span>
        </div>
      </section>
      <div className={styles.body}>
        <Suspense fallback={<p className="wrap">Loading the menu…</p>}>
          <MenuBrowser />
        </Suspense>
      </div>
    </>
  );
}
