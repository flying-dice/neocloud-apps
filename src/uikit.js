import 'uikit-lit/styles/fleet-base';
import 'uikit-lit/components/atoms/image-view';
import 'uikit-lit/components/atoms/search-text-field';
import 'uikit-lit/components/organisms/popover';
import '../node_modules/uikit-lit/dist/foundation/system-fonts.js';
import { UIImage } from '../node_modules/uikit-lit/dist/foundation/image.js';

// The registry's icon names (the fleet's existing launcher symbols) drawn with the Phosphor glyphs the kit maps SF Symbols to.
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

UIImage.registerBundledSvgSymbols(Object.fromEntries(
  Object.entries(icons).map(([name, file]) => [name, glyphs['../node_modules/@phosphor-icons/core/assets/regular/' + file + '.svg']]),
));

/** A registry icon name the launcher draws, or the generic app glyph. */
export function appSymbol(name) {
  return Object.hasOwn(icons, name) ? name : 'app';
}
