/**
 * Chart.js datasets for ChartCanvas, kept apart from Chart.js so they can be
 * tested without a canvas. A line with no value at a label (null) runs on
 * past it. Marks follow the dataviz specs: 2px lines with
 * 8px dots ringed in the surface colour; bars at most 24px thick with a 4px
 * rounded end.
 * @param {'line' | 'bar'} kind
 * @param {{ label: string, values: (number | null)[] }[]} series
 * @param {{ series: string[], surface: string }} colors
 */
export function chartDatasets(kind, series, colors) {
  return series.map((one, index) => {
    const color = colors.series[index % colors.series.length];
    return kind === 'line'
      ? {
          label: one.label,
          data: one.values,
          borderColor: color,
          backgroundColor: color,
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBorderColor: colors.surface,
          pointBorderWidth: 2,
          // Two services are held on different days, so each has no value on
          // the other's: its line runs on past them rather than breaking.
          spanGaps: true,
        }
      : {
          label: one.label,
          data: one.values,
          backgroundColor: color,
          maxBarThickness: 24,
          borderRadius: 4,
          borderSkipped: 'start',
        };
  });
}
