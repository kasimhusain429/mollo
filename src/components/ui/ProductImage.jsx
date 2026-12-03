import Image from 'next/image';
import Render from './Render';
import styles from './ProductImage.module.css';

/**
 * A product's picture in a framed tile: Blender renders float on a tint of the
 * flavour's colour; photographs fill the frame.
 */
export default function ProductImage({ product, sizes = '30vw', className = '', priority = false }) {
  const tint = product.field?.[1] ?? '#fbe7df';
  const deep = product.field?.[0] ?? '#f6c9bc';
  return (
    <div
      className={`${styles.frame} ${className}`}
      data-kind={product.imageKind}
      data-pint={product.presentation === 'pint' || undefined}
      style={{ '--tint': tint, '--deep': deep }}
    >
      {product.imageKind === 'photo' ? (
        <Image src={product.image} alt={product.imageAlt ?? ''} fill sizes={sizes} priority={priority} />
      ) : (
        <Render src={product.image} alt="" sizes={sizes} priority={priority} className={styles.render} />
      )}
      {product.presentation === 'pint' && <span className={styles.pintBadge}>Pint</span>}
    </div>
  );
}
