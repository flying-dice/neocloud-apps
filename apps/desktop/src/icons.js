// The registry's icon names (the fleet's existing launcher symbols) as Framework7 Icons glyphs. Most names are already
// Framework7 Icons names; three older ones take the nearest glyph. Unknown names draw the generic app glyph.
const GLYPHS = {
  app: 'app',
  arrow_clockwise: 'arrow_clockwise',
  book_closed: 'book',
  chat_bubble_2_fill: 'chat_bubble_2_fill',
  chart_bar_alt_fill: 'chart_bar_alt_fill',
  checkmark_circle: 'checkmark_circle',
  checkmark_seal: 'checkmark_seal',
  chevron_left_slash_chevron_right: 'chevron_left_slash_chevron_right',
  clock: 'clock',
  cube_box: 'cube_box',
  gear_alt: 'gear_alt',
  globe: 'globe',
  lock_shield: 'lock_shield',
  magnifyingglass: 'search',
  pencil: 'pencil',
  person_crop_circle: 'person_crop_circle',
  plus_slash_minus: 'plus_slash_minus',
  speedometer: 'speedometer',
  square_grid_2x2: 'square_grid_2x2',
  square_pencil: 'square_pencil',
  terminal: 'greaterthan_square',
};

/** The Framework7 Icons glyph (the icon font) for a registry icon name. */
export const appGlyph = (name) => (Object.hasOwn(GLYPHS, name) ? GLYPHS[name] : GLYPHS.app);

/** Every glyph the launcher draws, for the checks. */
export const glyphs = () => Object.values(GLYPHS);
