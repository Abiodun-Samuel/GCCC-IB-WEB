import { describe, expect, test } from 'vitest';
import { chartDatasets } from './chartConfig';

const COLORS = { series: ['#1', '#2', '#3', '#4'], ink: '#5', line: '#6', surface: '#7' };

describe('chartDatasets', () => {
  test('a service’s line runs on past the days only another service was held', () => {
    // A Sunday and a midweek service: each has no value on the other's days.
    const [sunday, midweek] = chartDatasets(
      'line',
      [
        { label: 'Sunday service', values: [40, null, 42, null] },
        { label: 'Midweek service', values: [null, 18, null, 20] },
      ],
      COLORS,
    );

    expect(sunday).toMatchObject({ data: [40, null, 42, null], borderColor: '#1', spanGaps: true });
    expect(midweek).toMatchObject({ data: [null, 18, null, 20], borderColor: '#2', spanGaps: true });
  });

  test('bars are thin with a rounded end, in the series’ colours in order', () => {
    const [members] = chartDatasets('bar', [{ label: 'Members', values: [12, 8] }], COLORS);

    expect(members).toMatchObject({ backgroundColor: '#1', maxBarThickness: 24, borderRadius: 4 });
  });
});
