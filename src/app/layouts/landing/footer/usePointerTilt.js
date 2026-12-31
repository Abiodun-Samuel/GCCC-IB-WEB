import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useMotionValue, useSpring, useTransform } from 'framer-motion';

const isTouchDevice = () =>
  typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

const SPRING = { stiffness: 80, damping: 28 };

/**
 * The globe leaning toward the pointer as it moves over a section (the old
 * site's footer), on screens with a mouse.
 * @returns {{ area: object, tilt: object | null }} `area`: the props of the section it follows the pointer over;
 *   `tilt`: the globe's rotation (motion values), or null on touch screens
 */
export function usePointerTilt() {
  const ref = useRef(null);
  const frame = useRef(null);
  const isTouch = useMemo(() => isTouchDevice(), []);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-300, 300], [4, -4]), SPRING);
  const rotateY = useSpring(useTransform(mouseX, [-300, 300], [-4, 4]), SPRING);

  const onMouseMove = useCallback(
    (event) => {
      if (isTouch || frame.current) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        mouseX.set(event.clientX - rect.left - rect.width / 2);
        mouseY.set(event.clientY - rect.top - rect.height / 2);
      });
    },
    [isTouch, mouseX, mouseY],
  );
  const onMouseLeave = useCallback(() => {
    mouseX.set(0);
    mouseY.set(0);
  }, [mouseX, mouseY]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return { area: { ref, onMouseMove, onMouseLeave }, tilt: isTouch ? null : { rotateX, rotateY } };
}
