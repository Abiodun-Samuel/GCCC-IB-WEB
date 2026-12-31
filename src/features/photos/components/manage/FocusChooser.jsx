import { useId, useRef } from 'react';
import { PhotoButton } from '@/components/ui/PhotoButton/PhotoButton';
import { cn } from '@/lib/cn';
import { Photo } from '../Photo';

const STEP = 5;
const within = (value) => Math.min(100, Math.max(0, Math.round(value)));

/** Where an arrow key takes the marker; the others change nothing. */
const ARROWS = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

/** The shapes a photo gets cut to on the website: a wide row, and the hero's and a phone's upright tiles. */
const PREVIEWS = [
  { label: 'In a wide space', shape: 'aspect-video w-32' },
  { label: 'In a tall space', shape: 'aspect-[2/3] w-12' },
];

/** One direction of the marker for assistive technology: a slider, out of sight, that takes all four arrows. */
function Direction({ label, words, value, onChange, onKeyDown, describedBy }) {
  return (
    <input
      type="range"
      min={0}
      max={100}
      step={STEP}
      value={value}
      aria-label={label}
      aria-valuetext={words}
      aria-describedby={describedBy}
      onChange={(event) => onChange(within(event.target.valueAsNumber))}
      onKeyDown={onKeyDown}
      className="sr-only"
    />
  );
}

/**
 * Which part of a photo stays in view where it's cut to fit (ADR 0063): press
 * the photo there, drag the marker, or move it with the arrow keys. Two small
 * previews show what that keeps.
 * @param {{ photo: object, value: { x: number, y: number }, onChange: (focus: { x: number, y: number }) => void }} props
 */
export function FocusChooser({ photo, value, onChange }) {
  const hintId = useId();
  const stage = useRef(null);
  const shown = { ...photo, focus: value };

  const moveTo = (event) => {
    const box = stage.current.getBoundingClientRect();
    if (!box.width || !box.height) return;
    onChange({ x: within(((event.clientX - box.left) / box.width) * 100), y: within(((event.clientY - box.top) / box.height) * 100) });
  };
  const onKeyDown = (event) => {
    const by = ARROWS[event.key];
    if (!by) return;
    event.preventDefault();
    onChange({ x: within(value.x + by[0]), y: within(value.y + by[1]) });
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={stage}
        className="relative mx-auto max-h-[45dvh] overflow-hidden rounded-control bg-surface-muted select-none"
        style={{ aspectRatio: `${photo.width} / ${photo.height}`, width: `min(100%, 45dvh * ${photo.width / photo.height})` }}
      >
        {/* The mouse's and the finger's way to it; the keyboard's is the marker's two sliders. */}
        <PhotoButton label="Keep this part in view" tabIndex={-1} aria-hidden="true" onClick={moveTo} className="block size-full cursor-crosshair">
          <Photo photo={photo} alt="" sizes="(min-width: 768px) 28rem, 90vw" priority className="size-full" />
        </PhotoButton>
        <div
          data-marker=""
          onPointerDown={(event) => event.currentTarget.setPointerCapture?.(event.pointerId)}
          onPointerMove={(event) => event.buttons > 0 && moveTo(event)}
          className="absolute size-10 -translate-1/2 cursor-grab touch-none rounded-full border-2 border-on-feature bg-stage/30 shadow-[0_0_0_2px_rgb(0_0_0/0.35)] active:cursor-grabbing has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
          style={{ left: `${value.x}%`, top: `${value.y}%` }}
        >
          <Direction
            label="Part that stays in view, across"
            words={`${value.x}% from the left`}
            value={value.x}
            onChange={(x) => onChange({ ...value, x })}
            onKeyDown={onKeyDown}
            describedBy={hintId}
          />
          <Direction
            label="Part that stays in view, down"
            words={`${value.y}% from the top`}
            value={value.y}
            onChange={(y) => onChange({ ...value, y })}
            onKeyDown={onKeyDown}
            describedBy={hintId}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <p id={hintId} className="min-w-0 grow basis-40 text-caption text-ink-muted">
          Press the part that must stay in view, a face for example. The website cuts photos to fit some places.
        </p>
        <div aria-hidden="true" className="flex items-end gap-3">
          {PREVIEWS.map(({ label, shape }) => (
            <figure key={label} className="flex flex-col items-center gap-1">
              <Photo photo={shown} alt="" sizes="8rem" className={cn('h-auto rounded-inner bg-surface-muted', shape)} />
              <figcaption className="text-micro text-ink-muted">{label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
