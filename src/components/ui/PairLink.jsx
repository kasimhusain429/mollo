import TLink from '@/components/chrome/TLink';
import styles from './PairLink.module.css';

export function Arrow({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A pill label docked to a round arrow button; on hover the arrow rolls through
 * and the pill fills. `tone` is 'dark' (cocoa) or 'light' (milk).
 */
export default function PairLink({ href, children, tone = 'dark', external = false, className = '', ...rest }) {
  const inner = (
    <>
      <span className={styles.label}>{children}</span>
      <span className={styles.circle}>
        <Arrow className={styles.a1} />
        <Arrow className={styles.a2} />
      </span>
    </>
  );
  const cls = `${styles.pair} ${className}`;
  if (external) {
    return (
      <a href={href} className={cls} data-tone={tone} target="_blank" rel="noreferrer" {...rest}>
        {inner}
      </a>
    );
  }
  return (
    <TLink href={href} className={cls} data-tone={tone} {...rest}>
      {inner}
    </TLink>
  );
}
