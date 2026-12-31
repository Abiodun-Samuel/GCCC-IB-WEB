import { afterEach, describe, expect, test, vi } from 'vitest';
import { QR_QUIET_ZONE, qrPath, qrPngBlob, qrSvgMarkup } from './qrFiles';

const GRID = ['101', '010', '111'];

describe('qrPath', () => {
  test('draws one square per dark module, shifted by the quiet zone', () => {
    const path = qrPath(GRID);

    expect(path.match(/M/g)).toHaveLength(6);
    expect(path).toContain(`M${QR_QUIET_ZONE} ${QR_QUIET_ZONE}h1v1h-1z`);
    expect(path).toContain(`M${QR_QUIET_ZONE + 1} ${QR_QUIET_ZONE + 1}h1v1h-1z`);
    expect(path).not.toContain(`M${QR_QUIET_ZONE + 1} ${QR_QUIET_ZONE}h`);
  });
});

describe('qrSvgMarkup', () => {
  test('is a standalone black-on-white SVG with the quiet zone, sized for print', () => {
    const svg = qrSvgMarkup(GRID, { moduleSize: 10 });
    const side = GRID.length + 2 * QR_QUIET_ZONE;

    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).toContain(`viewBox="0 0 ${side} ${side}"`);
    expect(svg).toContain(`width="${side * 10}"`);
    expect(svg).toContain('fill="#fff"');
    expect(svg).toContain('fill="#000"');
  });
});

describe('qrPngBlob', () => {
  afterEach(() => vi.restoreAllMocks());

  test('paints the quiet zone white and each dark module black, then makes a PNG', async () => {
    const painted = [];
    const context = {
      set fillStyle(value) {
        painted.push(['style', value]);
      },
      fillRect: (...rect) => painted.push(['rect', ...rect]),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function toBlob(done, type) {
      done(new Blob([`${this.width}x${this.height}`], { type }));
    });

    const blob = await qrPngBlob(GRID, { moduleSize: 2 });
    const side = (GRID.length + 2 * QR_QUIET_ZONE) * 2;

    expect(blob.type).toBe('image/png');
    expect(await blob.text()).toBe(`${side}x${side}`);
    expect(painted[0]).toEqual(['style', '#fff']);
    expect(painted[1]).toEqual(['rect', 0, 0, side, side]);
    expect(painted.filter(([kind]) => kind === 'rect')).toHaveLength(1 + 6);
  });
});
