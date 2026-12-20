import { NCImage } from '@neocloud/kit';

// The prototype's symbols the kit doesn't bundle yet (a shared need), drawn here as an asset catalog's custom symbols
// would be, at the size of the bundled ones (17 pt) and a stem per weight (regular in a row, semibold on a tile).
//
// opticaldisc: Images' symbol, a disc (Docker's image as a disk image), traced from the prototype's 17 pt drawing: its
// rim, the ring round its hole, the hole, and four short lines of light between them, two upper right, two lower left.
// The lines meet the ring and the rim without overlapping them, so a translucent tint (an empty state's grey) stays even.
const RAYS = [-73, -25, 107, 155].map(degrees => (degrees * Math.PI) / 180);
const disc = (stem: number) => {
  const stroke = `fill="none" stroke="currentColor" stroke-width="${stem}"`;
  const from = 2.85 + stem / 2, to = 8.5 - stem;
  const at = (r: number, a: number) => `${(8.5 + r * Math.cos(a)).toFixed(2)} ${(8.5 + r * Math.sin(a)).toFixed(2)}`;
  return { viewBox: '0 0 17 17', aspect: 1,
    svg: `<circle cx="8.5" cy="8.5" r="${8.5 - stem / 2}" ${stroke}/><circle cx="8.5" cy="8.5" r="2.85" ${stroke}/><circle cx="8.5" cy="8.5" r="0.95" ${stroke}/>`
      + `<path d="${RAYS.map(a => `M${at(from, a)}L${at(to, a)}`).join('')}" ${stroke}/>` };
};
const regular = disc(1.4);
const OPTICAL_DISC = {
  width: 17, height: 17, baseline: 2.6, svg: regular.svg, viewBox: regular.viewBox,
  variants: { 'regular-medium': regular, 'medium-medium': disc(1.6), 'semibold-medium': disc(1.8), 'bold-medium': disc(2.0) },
};
NCImage.registerSymbolProvider(name => (name === 'opticaldisc' ? OPTICAL_DISC : undefined));
