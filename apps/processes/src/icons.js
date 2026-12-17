// The prototype's SF Symbol names, drawn with Framework7 Icons. Most names are Framework7 Icons names with dots for
// underscores. The rest take the nearest glyph the font has (requirements/designs/004-framework7.md, Glyphs).
const NEAREST = {
  'cpu': 'gauge',
  'memorychip': 'rectangle_grid_3x2',
  'arrow.left.arrow.right': 'arrow_right_arrow_left',
  'internaldrive': 'archivebox',
  'arrow.triangle.2.circlepath': 'arrow_2_circlepath',
  'terminal': 'greaterthan_square',
  'magnifyingglass': 'search',
  'questionmark.circle.fill': 'question_circle_fill',
  'line.3.horizontal.decrease': 'line_horizontal_3_decrease',
  'sidebar.leading': 'sidebar_left',
  'chevron.backward': 'chevron_left',
};

/** The font's names the app can draw. A provider's unknown symbol draws the default process tile. */
const KNOWN = new Set([
  'list_bullet', 'gauge', 'waveform', 'rectangle_grid_3x2', 'arrow_right_arrow_left', 'archivebox', 'square_stack_3d_up',
  'macwindow', 'globe', 'square_grid_2x2', 'arrow_2_circlepath', 'text_alignleft', 'greaterthan_square', 'search',
  'question_circle_fill', 'line_horizontal_3_decrease', 'sidebar_left', 'chevron_left', 'arrow_clockwise', 'xmark_circle',
  'hand_raised', 'checkmark_circle_fill', 'exclamationmark_triangle_fill', 'exclamationmark_triangle', 'play_circle_fill',
  'moon_fill', 'hourglass', 'stop_circle_fill', 'pause_circle_fill', 'xmark_circle_fill', 'checkmark',
]);

export function glyph(symbol) {
  const name = NEAREST[symbol] ?? String(symbol).replaceAll('.', '_');
  return KNOWN.has(name) ? name : 'square_stack_3d_up';
}
