import { useMediaQuery } from '@/hooks/useMediaQuery';

/** Which of the wall's layouts this screen gets (WALL_ROWS), kept up to date as a window is resized or a tablet turned. */
export function useWallScreen() {
  const wide = useMediaQuery('(min-width: 1024px)');
  const medium = useMediaQuery('(min-width: 640px)');
  if (wide) return 'wide';
  return medium ? 'medium' : 'narrow';
}
