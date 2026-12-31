import { useEffect, useId, useRef } from 'react';
import { Label, Slider, SliderOutput, SliderThumb, SliderTrack } from 'react-aria-components';
import { CONTROL_BLOCK } from '@/components/ui/controlSize';
import { fitWithin } from '@/lib/files/squareImage';
import { ZOOM, moveBy, nudge, zoomOf, zoomTo } from '../utils/photoFrame';

/** The photo is drawn at twice its largest box (520 px), so it stays sharp. */
const DRAWN_LONGEST = 1040;
/** The preview: 96 px, drawn at twice that. */
const PREVIEW_SIDE = 192;

const percent = (part, whole) => `${(part / whole) * 100}%`;

/**
 * The photo with a round frame to drag onto the face (phase R, ADR 0054),
 * zoomed with a slider, moved with the arrow keys and zoomed with + and −,
 * and a 96 px preview of the face as it will look. The photo fills at most
 * 420 px of height on a phone (half the screen on a short one) and 520 px
 * above that. From 768 px wide the zoom and `children` (the dialog's tick
 * and buttons) sit in a column beside the photo, so a short laptop screen
 * shows it all. Drawing does nothing where the browser can't draw (tests).
 * @param {{ bitmap: ImageBitmap, frame: { x: number, y: number, side: number }, onChange: (frame: { x: number, y: number, side: number }) => void, children?: React.ReactNode }} props
 */
export function PhotoFrame({ bitmap, frame, onChange, children }) {
  const hintId = useId();
  const stage = useRef(null);
  const photo = useRef(null);
  const preview = useRef(null);
  const drag = useRef(null);
  const { width, height } = bitmap;
  const drawn = fitWithin(width, height, DRAWN_LONGEST);
  const zoom = Math.round(zoomOf(frame, width, height) / ZOOM.step) * ZOOM.step;

  useEffect(() => {
    photo.current?.getContext('2d')?.drawImage(bitmap, 0, 0, drawn.width, drawn.height);
  }, [bitmap, drawn.width, drawn.height]);

  useEffect(() => {
    const context = preview.current?.getContext('2d');
    context?.clearRect(0, 0, PREVIEW_SIDE, PREVIEW_SIDE);
    context?.drawImage(bitmap, frame.x, frame.y, frame.side, frame.side, 0, 0, PREVIEW_SIDE, PREVIEW_SIDE);
  }, [bitmap, frame]);

  const startDrag = (event) => {
    const box = stage.current.getBoundingClientRect();
    if (!box.width) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    // From where the drag began, so whole-pixel rounding never adds up.
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      frame,
      scale: width / box.width,
    };
  };
  const moveDrag = (event) => {
    const start = drag.current;
    if (start?.pointerId !== event.pointerId) return;
    const dx = (event.clientX - start.x) * start.scale;
    const dy = (event.clientY - start.y) * start.scale;
    onChange(moveBy(start.frame, dx, dy, width, height));
  };
  const endDrag = (event) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };
  const onKeyDown = (event) => {
    const next = nudge(frame, event.key, width, height);
    if (next === frame) return;
    event.preventDefault();
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-6">
      <div className="flex min-w-0 flex-col gap-2 md:flex-1">
        <div
          ref={stage}
          className="relative mx-auto overflow-hidden rounded-control bg-surface-muted select-none [--stage-h:min(420px,50dvh)] sm:[--stage-h:min(520px,55dvh)] md:[--stage-h:min(520px,calc(92dvh-9rem))]"
          style={{
            aspectRatio: `${width} / ${height}`,
            width: `min(100%, var(--stage-h) * ${width / height})`,
          }}
        >
          <canvas
            ref={photo}
            width={drawn.width}
            height={drawn.height}
            aria-hidden="true"
            className="absolute inset-0 size-full"
          />
          {/* A button, so the keyboard reaches it; dragging and keys move it, a press does nothing. */}
          <button
            type="button"
            aria-label="Face frame"
            aria-describedby={hintId}
            data-x={frame.x}
            data-y={frame.y}
            data-side={frame.side}
            onKeyDown={onKeyDown}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute aspect-square cursor-grab touch-none rounded-full shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] ring-2 ring-white active:cursor-grabbing focus-visible:outline-3 focus-visible:-outline-offset-6 focus-visible:outline-focus"
            style={{
              left: percent(frame.x, width),
              top: percent(frame.y, height),
              width: percent(frame.side, width),
            }}
          />
        </div>
        <p id={hintId} className="text-caption text-ink-muted">
          Drag the circle onto their face, or use the arrow keys. Plus and minus zoom.
        </p>
      </div>
      <div className="flex flex-col gap-5 md:w-72 md:shrink-0">
        <div className="flex items-center gap-4 md:flex-col md:items-stretch">
          <div className="flex shrink-0 flex-col items-center gap-1.5">
            <canvas
              ref={preview}
              width={PREVIEW_SIDE}
              height={PREVIEW_SIDE}
              aria-hidden="true"
              className="size-24 rounded-full bg-surface-muted"
            />
            <p className="text-caption text-ink-muted">How it will look</p>
          </div>
          <Slider
            value={zoom}
            minValue={ZOOM.min}
            maxValue={ZOOM.max}
            step={ZOOM.step}
            onChange={(value) => onChange(zoomTo(frame, value, width, height))}
            className="flex min-w-0 flex-1 flex-col gap-1 md:flex-none"
          >
            <div className="flex items-center justify-between gap-2">
              <Label className="text-ui font-medium text-ink">Zoom</Label>
              <SliderOutput className="text-ui text-ink-muted">
                {({ state }) => `${state.getThumbValue(0)}×`}
              </SliderOutput>
            </div>
            <SliderTrack className={`relative w-full ${CONTROL_BLOCK.md}`}>
              {({ state }) => (
                <>
                  <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-line" />
                  <div
                    className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary-600"
                    style={{ width: `${state.getThumbPercent(0) * 100}%` }}
                  />
                  <SliderThumb className="top-1/2 -mt-3 size-6 rounded-full border-2 border-primary-600 bg-surface-raised shadow-sm data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-focus" />
                </>
              )}
            </SliderTrack>
          </Slider>
        </div>
        {children}
      </div>
    </div>
  );
}
