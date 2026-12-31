import { useRef } from 'react';

/** A drag this far, or this fast (pixels a millisecond) over at least a finger's width, is a swipe. */
const FAR = 80;
const FAST = 0.5;
const LEAST = 24;

/** Whether the page is zoomed in: a finger then moves around the photo, not to the next one. */
const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;

/**
 * Swiping between photos with a finger or a pen. The photo follows the finger
 * (the element's `--drag`, so nothing is drawn again as it moves), and with
 * nothing further that way it gives only a little. Scrolling and pinching stay
 * the browser's own (`touch-action`), and a second finger ends the drag.
 * @param {{ onNext?: () => void, onPrevious?: () => void }} moves left out at the ends
 * @returns the element's pointer handlers
 */
export function useSwipe({ onNext, onPrevious }) {
  const drag = useRef(null);

  const follow = (element, by) => element.style.setProperty('--drag', `${by}px`);
  const letGo = (element) => {
    drag.current = null;
    delete element.dataset.dragging;
    follow(element, 0);
  };

  return {
    onPointerDown: (event) => {
      if (event.pointerType === 'mouse') return;
      if (!event.isPrimary) {
        letGo(event.currentTarget);
        return;
      }
      if (isZoomed()) return;
      drag.current = { id: event.pointerId, x: event.clientX, at: event.timeStamp, by: 0 };
    },
    onPointerMove: (event) => {
      const started = drag.current;
      if (started?.id !== event.pointerId) return;
      started.by = event.clientX - started.x;
      event.currentTarget.dataset.dragging = '';
      const further = started.by < 0 ? onNext : onPrevious;
      follow(event.currentTarget, further ? started.by : started.by / 4);
    },
    onPointerUp: (event) => {
      const started = drag.current;
      if (started?.id !== event.pointerId) return;
      const distance = Math.abs(started.by);
      const speed = distance / Math.max(1, event.timeStamp - started.at);
      letGo(event.currentTarget);
      if (distance < FAR && (distance < LEAST || speed < FAST)) return;
      if (started.by < 0) onNext?.();
      else onPrevious?.();
    },
    onPointerCancel: (event) => letGo(event.currentTarget),
  };
}
