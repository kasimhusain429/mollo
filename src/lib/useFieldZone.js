'use client';

import { ScrollTrigger, useGSAP } from '@/lib/gsap';
import { setField } from '@/lib/field';

/**
 * Re-colour the global cream field while `ref` sits across the middle of the
 * viewport. Each zone sets its palette on the way in from either direction, so
 * scrolling back up hands the colour back to the section above.
 */
export function useFieldZone(ref, palette, { start = 'top 55%', end = 'bottom 55%' } = {}) {
  useGSAP(
    () => {
      if (!ref.current || !palette) return undefined;
      const st = ScrollTrigger.create({
        trigger: ref.current,
        start,
        end,
        onToggle: (self) => self.isActive && setField(palette),
      });
      return () => st.kill();
    },
    { dependencies: [palette?.join(',')] },
  );
}
