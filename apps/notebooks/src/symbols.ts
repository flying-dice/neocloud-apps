import { NCImage } from '@neocloud/kit';

/**
 * SF Symbols the kit has geometry for but no open glyph, so it draws them as an empty rounded frame (packages/kit
 * sf-symbols.ts, openLayers). Until the kit bundles one, the app draws its own, in the symbol's real box: note.text
 * (the note: a page with a filled header band and three lines of text, the last shorter), as the prototype shows it in
 * All Notes, Go to Note and No Notes. Its box is the kit's measured note.text at 17 pt, medium scale, regular weight:
 * 20.78 × 17.61 pt, the outline at (2.12, 1.16) 16.54 × 15.28, baseline 1.66.
 */
const page = 'M4.717 1.162H16.06A2.6 2.6 0 0 1 18.66 3.762V13.844A2.6 2.6 0 0 1 16.06 16.444H4.717A2.6 2.6 0 0 1 2.117 13.844V3.762A2.6 2.6 0 0 1 4.717 1.162Z'
  + 'M4.817 5.21A1.4 1.4 0 0 0 3.417 6.61V13.744A1.4 1.4 0 0 0 4.817 15.144H15.96A1.4 1.4 0 0 0 17.36 13.744V6.61A1.4 1.4 0 0 0 15.96 5.21Z';
const line = (y: number, end: number) => `<rect x="5.39" y="${y - 0.5}" width="${end - 5.39}" height="1" rx="0.5" fill="currentColor"/>`;

NCImage.registerSymbols({
  'note.text': {
    viewBox: '0 0 20.776 17.606', width: 20.776, height: 17.606, baseline: 1.66,
    svg: `<path d="${page}" fill="currentColor" fill-rule="evenodd"/>${line(8.04, 15.25)}${line(10.5, 15.25)}${line(12.96, 12)}`,
  },
});
