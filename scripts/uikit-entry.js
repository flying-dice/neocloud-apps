import '../node_modules/uikit-lit/dist/foundation/system-fonts.js';
import '../node_modules/uikit-lit/dist/components/atoms/image-view.js';
import '../node_modules/uikit-lit/dist/components/atoms/search-text-field.js';
import '../node_modules/uikit-lit/dist/components/organisms/popover.js';
import { UIImage } from '../node_modules/uikit-lit/dist/foundation/image.js';

const glyphs = import.meta.glob('../node_modules/@phosphor-icons/core/assets/regular/{arrow-clockwise,book,chart-bar,check-circle,clock,code,cube,dots-three,gear,globe,grid-four,lock,magnifying-glass,note-pencil,pencil,plus-minus,seal-check,shield-check,speedometer,square,terminal-window,x,x-circle}.svg', {
  eager: true, query: '?raw', import: 'default',
});

const icons = {
  app: 'square',
  arrow_clockwise: 'arrow-clockwise',
  book_closed: 'book',
  chart_bar_alt_fill: 'chart-bar',
  checkmark_circle: 'check-circle',
  checkmark_seal: 'seal-check',
  chevron_left_slash_chevron_right: 'code',
  clock: 'clock',
  cube_box: 'cube',
  ellipsis: 'dots-three',
  gear_alt: 'gear',
  globe: 'globe',
  lock_shield: 'shield-check',
  magnifyingglass: 'magnifying-glass',
  pencil: 'pencil',
  plus_slash_minus: 'plus-minus',
  speedometer: 'speedometer',
  square_grid_2x2: 'grid-four',
  square_pencil: 'note-pencil',
  terminal: 'terminal-window',
  xmark: 'x',
  'xmark.circle.fill': 'x-circle',
};

UIImage.registerSymbols(Object.fromEntries(Object.entries(icons).map(([name, file]) => {
  const source = glyphs['../node_modules/@phosphor-icons/core/assets/regular/' + file + '.svg'];
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
  return [name, { viewBox: svg.getAttribute('viewBox'), svg: '<g fill="currentColor">' + svg.innerHTML + '</g>' }];
})));

export function appSymbol(name) {
  return Object.hasOwn(icons, name) ? name : 'app';
}
