'use client';

import Link from 'next/link';
import { useNavigate } from './Providers';

/** next/link that plays the cream curtain between pages (and scrolls smoothly for #anchors). */
export default function TLink({ href, onClick, children, ...rest }) {
  const { navigate } = useNavigate();

  const handle = (e) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (rest.target === '_blank' || /^(https?:|mailto:|tel:)/.test(href)) return;
    e.preventDefault();
    navigate(href);
  };

  return (
    <Link href={href} onClick={handle} {...rest}>
      {children}
    </Link>
  );
}
