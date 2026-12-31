import { memo, useCallback, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { BRAND } from '@/features/homepage/components/shared/AnimatedBackground';
import { LogoTile } from '@/features/homepage/components/shared/LogoTile';
import { PhotoSlider } from './PhotoSlider';

const BRACKETS = [
  {
    pos: 'top-[-8px] left-[-8px]',
    bar: 'top-0 left-0 w-full h-[2px]',
    line: 'top-0 left-0 w-[2px] h-full',
  },
  {
    pos: 'top-[-8px] right-[-8px]',
    bar: 'top-0 right-0 w-full h-[2px]',
    line: 'top-0 right-0 w-[2px] h-full',
  },
  {
    pos: 'bottom-[-8px] left-[-8px]',
    bar: 'bottom-0 left-0 w-full h-[2px]',
    line: 'bottom-0 left-0 w-[2px] h-full',
  },
  {
    pos: 'bottom-[-8px] right-[-8px]',
    bar: 'bottom-0 right-0 w-full h-[2px]',
    line: 'bottom-0 right-0 w-[2px] h-full',
  },
];

const LocationBadge = memo(({ place }) => (
  <div
    className="absolute bottom-16 left-3 z-20 flex items-center gap-1.5 px-2 py-1"
    style={{ backgroundColor: 'rgba(255,255,255,0.93)' }}
  >
    <MapPin className="h-2.5 w-2.5 shrink-0" style={{ color: BRAND }} strokeWidth={2.5} />
    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-700">
      {place}
    </span>
  </div>
));
LocationBadge.displayName = 'About.LocationBadge';

/** What's in the frame: the photos, the church's logo while there are none, or nothing yet while they load. */
const FrameContent = ({ photos, loading, name, logoUrl, paused }) => {
  if (loading) return <div className="absolute inset-0 animate-pulse bg-[#dde9f3] dark:bg-[#17334b]" />;
  if (photos.length === 0) return <LogoTile name={name} logoUrl={logoUrl} className="absolute inset-0" />;
  return <PhotoSlider photos={photos} paused={paused} />;
};

/**
 * About's framed photos (the dashboard's, ADR 0063), or the church's logo
 * while there are none; the frame is the same either way, and while they load.
 * @param {{ name: string, place?: string | null, logoUrl?: string | null, photos: object[], loading?: boolean }} props
 *   the church's name, where it is (no badge without it) and its logo
 */
const ImagePanel = memo(({ name, place, logoUrl, photos, loading = false }) => {
  // It holds still while the pointer or the keyboard is on it, and never moves
  // with reduced motion (WCAG 2.2.2: moving content can be paused).
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const hold = useCallback(() => setHeld(true), []);
  const release = useCallback(() => setHeld(false), []);

  return (
    <div
      className="relative pb-6 pr-6"
      onMouseEnter={hold}
      onMouseLeave={release}
      onFocus={hold}
      onBlur={release}
    >
      {/* Offset background frame */}
      <div
        className="pointer-events-none absolute"
        style={{
          inset: 0,
          bottom: '1.5rem',
          right: '1.5rem',
          transform: 'translate(10px,10px)',
          border: `1.5px solid ${BRAND}`,
          opacity: 0.28,
        }}
      />

      <div data-about-frame="" className="relative aspect-[4/3] overflow-visible">
        {BRACKETS.map(({ pos, bar, line }) => (
          <div key={pos} className={`pointer-events-none absolute z-30 h-6 w-6 ${pos}`}>
            <span className={`absolute ${bar}`} style={{ backgroundColor: BRAND }} />
            <span className={`absolute ${line}`} style={{ backgroundColor: BRAND }} />
          </div>
        ))}

        <div className="absolute inset-0 overflow-hidden">
          <FrameContent photos={photos} loading={loading} name={name} logoUrl={logoUrl} paused={held || reduced} />
          {place && <LocationBadge place={place} />}
        </div>
      </div>

      <div className="absolute -bottom-2 -right-2 z-30 flex items-stretch bg-white shadow dark:bg-gray-900">
        <div style={{ width: 3, backgroundColor: BRAND }} />
        <div className="px-3 py-2">
          <p className="mb-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-gray-600 dark:text-gray-400">
            {name}
          </p>
        </div>
      </div>
    </div>
  );
});
ImagePanel.displayName = 'About.ImagePanel';

export default ImagePanel;
