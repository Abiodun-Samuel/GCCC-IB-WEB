import { useRef } from 'react';
import { motion as Motion, useInView } from 'framer-motion';
import { BRAND_RGB } from '@/features/homepage/components/shared/AnimatedBackground';
import { EASE_OUT } from '@/features/homepage/components/shared/motion';
import GlobeErrorBoundary from './GlobeErrorBoundary';
import LiveGlobe from './LiveGlobe';

/** The globe's room, kept before it mounts and if it ever fails. */
const GLOBE_SLOT = <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[560px]" />;

/**
 * The spinning globe with the church pinned on it (the old site's), as wide as
 * its place and 560px at most. It mounts as it nears the screen, so its code
 * and pictures load then; if it ever fails, its room stays and the page goes on.
 * @param {{
 *   home: ReturnType<typeof import('@/features/homepage').homeChurch>,
 *   tilt: object | null,
 *   className?: string,
 * }} props `tilt`: its pointer-led rotation (usePointerTilt)
 */
export function ChurchGlobe({ home, tilt, className = '' }) {
  const slot = useRef(null);
  const near = useInView(slot, { once: true, margin: '200px' });
  const inView = useInView(slot, { once: true, margin: '-80px' });

  return (
    <Motion.div
      initial={{ opacity: 0, scale: 0.88 }}
      animate={inView ? { opacity: 1, scale: 1 } : {}}
      transition={{ duration: 1.1, ease: EASE_OUT }}
      style={{ ...tilt, transformPerspective: 1000 }}
      className={`flex flex-col items-center ${className}`}
    >
      <div ref={slot} className="ft-float relative w-full">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[8%] rounded-full blur-[90px]"
          style={{ background: `rgba(${BRAND_RGB},0.13)` }}
        />
        {near ? (
          <GlobeErrorBoundary fallback={GLOBE_SLOT}>
            <LiveGlobe name={home.name} place={home.place} />
          </GlobeErrorBoundary>
        ) : (
          GLOBE_SLOT
        )}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none -mt-3 h-5 w-3/5 rounded-full blur-2xl"
        style={{ background: `rgba(${BRAND_RGB},0.20)` }}
      />
    </Motion.div>
  );
}
