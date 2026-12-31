import { memo, useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { PhotoButton } from '@/components/ui/PhotoButton/PhotoButton';
import { BRAND } from '@/features/homepage/components/shared/AnimatedBackground';
import { Photo, photoWords } from '@/features/photos';

const SLIDE_INTERVAL = 3200;
const THUMB_COUNT = 5;
const SLIDE_SIZES = '(max-width: 1023px) 100vw, 50vw';

const ProgressBar = memo(({ current, duration, paused }) => (
  <div className="absolute left-0 right-0 top-0 z-20 h-[2px] bg-white/10">
    <div
      key={`pb-${current}`}
      className="about-pb-fill h-full"
      style={{ backgroundColor: BRAND, animationDuration: `${duration}ms`, animationPlayState: paused ? 'paused' : 'running' }}
    />
  </div>
));
ProgressBar.displayName = 'About.ProgressBar';

const SlideCounter = memo(({ current, total }) => (
  <div className="absolute right-4 top-4 z-20">
    <div
      className="flex items-center gap-1.5 px-2 py-1"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)' }}
    >
      <Camera className="h-3 w-3 text-white/60" strokeWidth={1.5} />
      <span className="select-none font-mono text-[10px] font-bold tabular-nums tracking-widest text-white/80">
        {String(current + 1).padStart(2, '0')}&thinsp;/&thinsp;{String(total).padStart(2, '0')}
      </span>
    </div>
  </div>
));
SlideCounter.displayName = 'About.SlideCounter';

const ThumbnailStrip = memo(({ photos, current, onSelect }) => {
  const half = Math.floor(THUMB_COUNT / 2);
  const start = Math.min(Math.max(0, current - half), Math.max(0, photos.length - THUMB_COUNT));
  const slice = photos.slice(start, start + THUMB_COUNT);

  return (
    <div
      className="absolute bottom-0 left-0 right-0 z-20 flex gap-1 px-2 pb-2 pt-6"
      style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.68) 0%, transparent 100%)' }}
    >
      {slice.map((photo) => {
        const realIdx = photos.indexOf(photo);
        const isActive = realIdx === current;
        return (
          // A 48px target (react.md: 40px on touch) whatever the picture's height; the picture sits at its foot.
          <PhotoButton
            key={photo.id}
            onClick={() => onSelect(realIdx)}
            label={photoWords(photo)}
            aria-current={isActive}
            className="flex h-12 flex-1 items-end bg-transparent"
          >
            <span
              className="relative block w-full overflow-hidden transition-all duration-300"
              style={{ height: isActive ? 48 : 32, opacity: isActive ? 1 : 0.5 }}
            >
              <Photo photo={photo} alt="" sizes="120px" className="block h-full w-full" />
              {isActive && (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{ boxShadow: `inset 0 0 0 1.5px ${BRAND}` }}
                />
              )}
            </span>
          </PhotoButton>
        );
      })}
    </div>
  );
});
ThumbnailStrip.displayName = 'About.ThumbnailStrip';

/** Cross-fades between slides using the glitch keyframes in theme.css, whose classes fill this wrapper with the photo. */
const GlitchSlider = memo(({ photos, current }) => {
  const [slides, setSlides] = useState({ leaving: null, entering: current });
  if (slides.entering !== current) setSlides({ leaving: slides.entering, entering: current });
  const leaving = photos[slides.leaving];
  const entering = photos[current];

  return (
    <div className="absolute inset-0">
      {leaving && <Photo key={`leave-${leaving.id}`} photo={leaving} alt="" sizes={SLIDE_SIZES} className="about-img-leaving" />}
      <Photo key={`enter-${entering.id}`} photo={entering} sizes={SLIDE_SIZES} className="about-img-entering" />
    </div>
  );
});
GlitchSlider.displayName = 'About.GlitchSlider';

/**
 * About's photos one after another (ADR 0063), in the dashboard's order, with
 * how far along it is and small ones to choose from; a photo by itself just
 * stands there.
 * @param {{ photos: object[], paused: boolean }} props `photos`: at least one; `paused` holds it still
 */
export const PhotoSlider = memo(({ photos, paused }) => {
  const [chosen, setChosen] = useState(0);
  // A refresh may bring fewer photos than there were.
  const current = chosen < photos.length ? chosen : 0;
  const several = photos.length > 1;
  const moving = several && !paused;

  useEffect(() => {
    if (!moving) return undefined;
    const timer = setInterval(() => setChosen((current + 1) % photos.length), SLIDE_INTERVAL);
    return () => clearInterval(timer);
  }, [moving, current, photos.length]);

  return (
    <>
      <GlitchSlider photos={photos} current={current} />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
      {several && (
        <>
          <ProgressBar current={current} duration={SLIDE_INTERVAL} paused={paused} />
          <SlideCounter current={current} total={photos.length} />
          <ThumbnailStrip photos={photos} current={current} onSelect={setChosen} />
        </>
      )}
    </>
  );
});
PhotoSlider.displayName = 'About.PhotoSlider';
