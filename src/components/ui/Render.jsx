import Image from 'next/image';
import sizes from '@/data/renders.json';

/** next/image for a Blender render in /public/renders, with its true intrinsic size. */
export default function Render({ src, alt = '', sizes: sizesAttr = '30vw', ...rest }) {
  const dim = sizes[src] ?? { w: 600, h: 600 };
  return <Image src={src} alt={alt} width={dim.w} height={dim.h} sizes={sizesAttr} {...rest} />;
}
