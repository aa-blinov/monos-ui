/**
 * Colour arithmetic for the custom colour panel: hex, RGB and HSV, the space
 * a saturation/brightness square and a hue strip are drawn in. Internal.
 */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** `#abc` or `#aabbcc` to `[r, g, b]`, or null when it is not a hex colour. */
export function parseHex(text) {
  const raw = String(text || '')
    .trim()
    .replace(/^#/, '');
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) return null;
  const full = raw.length === 3 ? [...raw].map((char) => char + char).join('') : raw;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16));
}

export function rgbToHex([r, g, b]) {
  return `#${[r, g, b]
    .map((channel) =>
      Math.round(clamp(channel, 0, 255))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Hue in degrees, saturation and value from 0 to 1. */
export function rgbToHsv([r, g, b]) {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let hue = 0;
  if (delta) {
    if (max === red) hue = ((green - blue) / delta) % 6;
    else if (max === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
  }
  return { h: (hue * 60 + 360) % 360, s: max ? delta / max : 0, v: max };
}

export function hsvToRgb({ h, s, v }) {
  const chroma = v * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - chroma;
  const [r, g, b] =
    h < 60
      ? [chroma, x, 0]
      : h < 120
        ? [x, chroma, 0]
        : h < 180
          ? [0, chroma, x]
          : h < 240
            ? [0, x, chroma]
            : h < 300
              ? [x, 0, chroma]
              : [chroma, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export const hsvToHex = (hsv) => rgbToHex(hsvToRgb(hsv));
export const hexToHsv = (hex) => {
  const rgb = parseHex(hex);
  return rgb ? rgbToHsv(rgb) : null;
};
