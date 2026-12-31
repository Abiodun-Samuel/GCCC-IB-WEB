import { memo } from 'react';
import { BRAND_RGB } from '@/features/homepage/components/shared/AnimatedBackground';

/** The same stars every time, so nothing jumps between draws. */
const STARS = Array.from({ length: 140 }, (_, i) => ({
  id: i,
  size: Math.sin(i * 7.31) > 0.8 ? 2.5 : Math.sin(i * 3.11) > 0.65 ? 1.5 : 1,
  top: ((Math.sin(i * 3.71) * 0.5 + 0.5) * 100).toFixed(3),
  left: ((Math.cos(i * 5.13) * 0.5 + 0.5) * 100).toFixed(3),
  opacity: (Math.abs(Math.sin(i * 2.93)) * 0.5 + 0.05).toFixed(3),
  dur: (2.5 + Math.abs(Math.sin(i * 1.37)) * 5).toFixed(2),
  delay: (Math.abs(Math.cos(i * 4.71)) * 6).toFixed(2),
}));

/** Soft blue lights: where each is, and how strong. */
const GLOWS = [
  { place: 'top-1/4 -left-48 size-[560px] blur-[150px]', alpha: 0.07 },
  { place: 'top-1/2 -right-40 size-[420px] blur-[120px]', alpha: 0.05 },
  { place: 'bottom-1/3 right-0 size-[400px] translate-x-1/3 blur-[130px]', alpha: 0.06 },
  { place: 'bottom-0 left-0 size-[340px] -translate-x-1/4 translate-y-1/3 blur-[110px]', alpha: 0.05 },
];

/**
 * The old site's starry night, behind the whole footer.
 * Decoration: put it first in a `relative overflow-clip` box on PAGE_BG.
 */
export const NightSky = memo(function NightSky() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-0 overflow-hidden" style={{ contain: 'strict' }}>
        {STARS.map((star) => (
          <div
            key={star.id}
            className="absolute rounded-full bg-white"
            style={{
              width: star.size,
              height: star.size,
              top: `${star.top}%`,
              left: `${star.left}%`,
              opacity: star.opacity,
              animation: `ft-twinkle ${star.dur}s ease-in-out ${star.delay}s infinite alternate`,
            }}
          />
        ))}
      </div>
      {/* Faded out at the top and bottom, so two skies meet without a line. */}
      <div className="absolute inset-0 mask-y-from-75%">
        {GLOWS.map(({ place, alpha }) => (
          <div key={place} className={`absolute rounded-full ${place}`} style={{ background: `rgba(${BRAND_RGB},${alpha})` }} />
        ))}
      </div>
    </div>
  );
});
