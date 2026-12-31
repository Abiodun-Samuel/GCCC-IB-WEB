// A QR code's grid (from the API: one string of 0s and 1s per row, 1 dark)
// as an SVG path, a standalone SVG file and a PNG. The files are black on
// white whatever the app's theme, so any scanner reads them.

/** Squares of white around the code, as the QR standard asks. */
export const QR_QUIET_ZONE = 4;

/**
 * One square per dark module, shifted by the quiet zone, in grid units.
 * @param {string[]} rows
 * @returns {string} an SVG path's `d`
 */
export function qrPath(rows) {
  let d = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === '1') d += `M${x + QR_QUIET_ZONE} ${y + QR_QUIET_ZONE}h1v1h-1z`;
    }
  });
  return d;
}

const sideOf = (rows) => rows.length + 2 * QR_QUIET_ZONE;

/**
 * The code as an SVG file, for print.
 * @param {string[]} rows
 * @param {{ moduleSize?: number }} [options] pixels per square in the file's default size
 * @returns {string}
 */
export function qrSvgMarkup(rows, { moduleSize = 10 } = {}) {
  const side = sideOf(rows);
  const size = side * moduleSize;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="${size}" height="${size}" shape-rendering="crispEdges">` +
    `<rect width="${side}" height="${side}" fill="#fff"/><path d="${qrPath(rows)}" fill="#000"/></svg>`
  );
}

/**
 * The code as a PNG, for screens and slides.
 * @param {string[]} rows
 * @param {{ moduleSize?: number }} [options] pixels per square
 * @returns {Promise<Blob>}
 */
export function qrPngBlob(rows, { moduleSize = 20 } = {}) {
  const side = sideOf(rows) * moduleSize;
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, side, side);
  context.fillStyle = '#000';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === '1') context.fillRect((x + QR_QUIET_ZONE) * moduleSize, (y + QR_QUIET_ZONE) * moduleSize, moduleSize, moduleSize);
    }
  });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The PNG could not be made.'))), 'image/png');
  });
}
