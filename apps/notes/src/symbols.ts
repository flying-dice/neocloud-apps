// The SF Symbols the design names that the kit's table doesn't draw yet (pin, pin.slash, folder.badge.plus, note.text
// and the iPad's expand arrows), registered as the app's own custom symbols, as an asset catalog's would be
// (NCImage.registerSymbols). Line drawings in the weight of the kit's open glyphs, on a 24-unit grid.
import { NCImage } from '@neocloud/kit';

const line = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d: string) => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>`;
const PIN_HEAD = 'M8.5 3h7';
const PIN_BODY = 'M9.5 3v6.2L6.5 13h11l-3-3.8V3';
const NEEDLE = 'M12 13v8';
const SLASH = 'M4 3.5l16 17';

/** A rounded rectangle as one closed subpath. */
const roundedRect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

const glyph = (svg: string) => ({ svg, viewBox: '0 0 24 24', width: 17, height: 17 });
// A bar draws its symbols' bottoms on the title's baseline: the expand arrows sit 4.5 pt under it, centred on the bar
// as SF Symbols' own are.
const barGlyph = (svg: string) => ({ svg, viewBox: '0 0 24 24', width: 18, height: 18, baseline: 3.5 });

(NCImage as unknown as { registerSymbols: (glyphs: Record<string, { svg: string; viewBox: string; width?: number; height?: number; baseline?: number }>) => void }).registerSymbols({
  'pin': glyph(line(PIN_HEAD) + line(PIN_BODY) + line(NEEDLE)),
  'pin.fill': glyph(line(PIN_HEAD) + solid(PIN_BODY + 'z') + line(NEEDLE)),
  'pin.slash': glyph(line(PIN_HEAD) + line(PIN_BODY) + line(NEEDLE) + line(SLASH)),
  'pin.slash.fill': glyph(line(PIN_HEAD) + solid(PIN_BODY + 'z') + line(NEEDLE) + line(SLASH)),
  // A folder with the filled plus badge at its top right, the plus cut out of the badge (even-odd).
  'folder.badge.plus': { viewBox: '0 0 29 20', width: 22.5, height: 15.5, baseline: 3.1,
    svg: line('M15.5 4.5H10.5l-2-2H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.5M1 7.5h14')
      + '<path fill="currentColor" fill-rule="evenodd" d="M17.5 6a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0zM22.2 2.6h1.6v2.6h2.6v1.6h-2.6v2.6h-1.6V6.8h-2.6V5.2h2.6z"/>' },
  // The empty list's picture, as the prototype's 48 pt note.text: a page whose top is a solid band, three lines of text
  // in its window (the last one short). Drawn in points in the kit's own 48 pt box for note.text (59 × 50), so it sits
  // where SF Symbols puts it; the window is cut out of the page (even-odd).
  'note.text': { viewBox: '0 0 59 50', width: 59 * 17 / 48, height: 50 * 17 / 48,
    svg: `<path fill="currentColor" fill-rule="evenodd" d="${roundedRect(6, 3.52, 46.67, 43.17, 4.6)}${roundedRect(9.83, 14.19, 39.09, 28.75, 2.5)}"/>`
      + ['M16.96 21.52H41.79', 'M16.96 28.6H41.79', 'M16.96 35.69H32.79'].map(d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round"/>`).join('') },
  'arrow.up.left.and.arrow.down.right': barGlyph(line('M4 4l6 6M4 4v5.5M4 4h5.5M20 20l-6-6M20 20v-5.5M20 20h-5.5')),
  'arrow.down.right.and.arrow.up.left': barGlyph(line('M10 10L4 4M10 10V4.5M10 10H4.5M14 14l6 6M14 14v5.5M14 14h5.5')),
});
