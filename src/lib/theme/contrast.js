/**
 * WCAG 2.x relative luminance of a #rrggbb colour.
 * @param {string} hex
 * @returns {number}
 */
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * The WCAG contrast ratio between two #rrggbb colours (1 to 21).
 * @param {string} foreground
 * @param {string} background
 * @returns {number}
 */
export const contrastRatio = (foreground, background) => {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
};
