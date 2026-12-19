import { UIImage, UIImageSymbolConfiguration } from '../src/index.ts';

const cache = new Map();

// The system colours as an icon draws them: an image is drawn once, so it can't follow the CSS variables the kit's
// cells use. These are UIKit's light values, which Settings keeps for its icons in both appearances.
const SYSTEM = {
  systemRed: '#FF3B30', systemOrange: '#FF9500', systemYellow: '#FFCC00', systemGreen: '#34C759', systemMint: '#00C7BE',
  systemTeal: '#30B0C7', systemCyan: '#32ADE6', systemBlue: '#007AFF', systemIndigo: '#5856D6', systemPurple: '#AF52DE',
  systemPink: '#FF2D55', systemBrown: '#A2845E', systemGray: '#8E8E93', black: '#000000',
};

/**
 * The Settings icon: an SF Symbol in white on a rounded square of a system colour (29 points, 7-point corners), as a
 * data URL any cell's `image` can show. `color` is a system colour name (systemBlue, systemGray…) or a CSS colour.
 */
export function iconTile(symbol, color = 'systemGray', size = 29) {
  const key = `${symbol}|${color}|${size}`;
  if (cache.has(key)) return cache.get(key);
  const glyph = UIImage.renderSymbol(symbol, UIImageSymbolConfiguration.withPointSize(size * 0.6, 'regular'), 3);
  const fill = SYSTEM[color] ?? color;
  let inner = '';
  if (glyph) {
    // The symbol's own drawing: its viewBox and its content, placed in a box centred in the tile at 70 % of its side (the symbol's box has some padding)
    // (Settings' proportion), keeping the symbol's aspect.
    const viewBox = glyph.svg.match(/viewBox="([^"]+)"/)?.[1] ?? `0 0 ${glyph.width} ${glyph.height}`;
    const content = glyph.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/currentColor/g, '#fff');
    const [, , vw, vh] = viewBox.split(/[\s,]+/).map(Number);
    const box = size * 0.7;
    const scale = Math.min(box / vw, box / vh);
    const w = vw * scale, h = vh * scale;
    inner = `<svg x="${(size - w) / 2}" y="${(size - h) / 2}" width="${w}" height="${h}" viewBox="${viewBox}" fill="#fff" overflow="visible">${content}</svg>`;
  }
  const url = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`
    + `<rect width="${size}" height="${size}" rx="${size * 0.225}" fill="${fill}"/>${inner}</svg>`);
  cache.set(key, url);
  return url;
}

/** A contact's monogram: initials on the system grey gradient, as a data URL (Contacts' avatar). */
export function monogram(name, size = 40) {
  // No name yet (a new contact): a question mark, as Contacts draws one.
  const initials = String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || '?';
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5abb8"/><stop offset="1" stop-color="#858994"/></linearGradient></defs>`
    + `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="url(#g)"/>`
    + `<text x="50%" y="50%" dy=".35em" text-anchor="middle" fill="#fff" font-family="-apple-system, system-ui, sans-serif" font-weight="600" font-size="${size * 0.42}">${initials}</text></svg>`);
}

/**
 * A group's picture, as Messages draws a group with no photo: up to three members' monograms overlapped in one circle's
 * space (two side by side, a third below), as a data URL any `image` or `avatar` takes.
 */
export function groupMonogram(names, size = 40) {
  const list = names.slice(0, 3);
  if (list.length < 2) return monogram(list[0] ?? '', size);
  const r = size * (list.length === 2 ? 0.34 : 0.3);
  const spots = list.length === 2 ? [[r, r], [size - r, size - r]] : [[r, r * 1.05], [size - r, r * 1.05], [size / 2, size - r]];
  const disc = (name, [cx, cy], index) => {
    const initials = String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('');
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#g${index})" stroke="#fff" stroke-width="${size * 0.03}"/>`
      + `<text x="${cx}" y="${cy}" dy=".35em" text-anchor="middle" fill="#fff" font-family="-apple-system, system-ui, sans-serif" font-weight="600" font-size="${r * 0.8}">${initials}</text>`;
  };
  const gradients = list.map((_, index) => `<linearGradient id="g${index}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5abb8"/><stop offset="1" stop-color="#858994"/></linearGradient>`).join('');
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><defs>${gradients}</defs>`
    + list.map((name, index) => disc(name, spots[index], index)).join('') + '</svg>');
}

/**
 * Members' pictures overlapped in a row, as Messages' "3 People": up to three monograms of `size`, each `overlap`
 * points over the next and cut clear of it by a 2 pt gap. Returns { src, width } (a data URL any image takes).
 */
export function stackedMonograms(names, size = 40, overlap = 26) {
  const list = names.slice(0, 3);
  const step = size - overlap, r = size / 2, width = size + step * Math.max(0, list.length - 1);
  const initials = name => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || '?';
  const disc = (name, index) => {
    const cx = r + index * step;
    // Each picture but the first is cut clear of the one over it.
    const mask = index ? ` mask="url(#m${index})"` : '';
    return `<g${mask}><circle cx="${cx}" cy="${r}" r="${r}" fill="url(#g)"/>`
      + `<text x="${cx}" y="${r}" dy=".35em" text-anchor="middle" fill="#fff" font-family="-apple-system, system-ui, sans-serif" font-weight="600" font-size="${size * 0.4}">${initials(name)}</text></g>`;
  };
  const masks = list.slice(1).map((_, i) => `<mask id="m${i + 1}" maskUnits="userSpaceOnUse"><rect width="${width}" height="${size}" fill="#fff"/>`
    + `<circle cx="${r + i * step}" cy="${r}" r="${r + 2}" fill="#000"/></mask>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${size}" width="${width}" height="${size}"><defs>`
    + `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5abb8"/><stop offset="1" stop-color="#858994"/></linearGradient>${masks}</defs>`
    + list.map(disc).reverse().join('') + '</svg>';
  return { src: 'data:image/svg+xml,' + encodeURIComponent(svg), width };
}
