import {
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { chartDatasets } from './chartConfig';

// Only the parts the app's charts use, so the chunk stays small.
Chart.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * The drawn chart (Chart.js on a canvas), loaded after the page by
 * ChartFigure. Its marks come from chartDatasets; a hairline grid, a legend
 * only for two series or more, and a hover tooltip.
 * The canvas is an image named by `summary`; the numbers are in ChartFigure's table.
 * @param {{
 *   kind: 'line' | 'bar',
 *   labels: string[],
 *   series: { label: string, values: (number | null)[] }[],
 *   horizontal?: boolean,
 *   summary: string,
 *   colors: { series: string[], ink: string, line: string, surface: string },
 * }} props
 */
export default function ChartCanvas({ kind, labels, series, horizontal = false, summary, colors }) {
  const datasets = chartDatasets(kind, series, colors);
  const axis = {
    grid: { color: colors.line },
    border: { color: colors.line },
    ticks: { color: colors.ink, precision: 0 },
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: reducedMotion() ? false : undefined,
    indexAxis: horizontal ? 'y' : 'x',
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: series.length > 1, labels: { color: colors.ink, usePointStyle: true } },
      tooltip: { enabled: true },
    },
    scales: {
      x: { ...axis, beginAtZero: true },
      y: { ...axis, beginAtZero: true },
    },
  };
  const Drawn = kind === 'line' ? Line : Bar;

  return <Drawn role="img" aria-label={summary} data={{ labels, datasets }} options={options} />;
}
