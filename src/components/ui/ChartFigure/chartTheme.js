import { useEffect, useState } from 'react';

/** The chart series' colour tokens, in their fixed order (theme.css). */
const SERIES_TOKENS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4'];

/**
 * The colours a chart draws with, read from the theme's tokens: a canvas
 * can't take CSS variables, so they're resolved here.
 * @returns {{ series: string[], ink: string, line: string, surface: string }}
 */
export function readChartColors() {
  const style = getComputedStyle(document.documentElement);
  const token = (name) => style.getPropertyValue(name).trim();
  return {
    series: SERIES_TOKENS.map(token),
    ink: token('--ink-muted'),
    line: token('--line'),
    surface: token('--surface'),
  };
}

/**
 * The chart colours, read again whenever the theme changes (the `dark`
 * class on <html>), so charts redraw in the dark palette.
 */
export function useChartColors() {
  const [colors, setColors] = useState(readChartColors);

  useEffect(() => {
    const observer = new MutationObserver(() => setColors(readChartColors()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return colors;
}
