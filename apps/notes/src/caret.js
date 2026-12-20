// Keeps the line being typed readable: below the page's translucent bar, which the page scrolls under, and above the
// software keyboard, which takes the bottom of the visual viewport.

const MIRRORED = ['boxSizing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth',
  'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle',
  'fontStretch', 'lineHeight', 'letterSpacing', 'wordSpacing', 'textTransform', 'textIndent', 'tabSize', 'whiteSpace',
  'overflowWrap', 'wordBreak'];

/** The caret's line in field, from the top of its text (before the field's own scrolling), in CSS pixels. A textarea
 *  has no caret geometry API, so a hidden copy of its text up to the caret is laid out at the field's text width. */
function caretLine(field) {
  const style = getComputedStyle(field);
  const copy = document.createElement('div');
  for (const property of MIRRORED) copy.style[property] = style[property];
  Object.assign(copy.style, {
    position: 'absolute', top: '0', left: '-9999px', visibility: 'hidden', overflow: 'hidden', height: 'auto',
    width: field.clientWidth + field.clientLeft * 2 + 'px', borderStyle: 'solid', borderColor: 'transparent',
  });
  copy.textContent = field.value.slice(0, field.selectionEnd);
  const caret = document.createElement('span');
  caret.textContent = '\u200b';
  copy.append(caret);
  document.body.append(copy);
  const height = parseFloat(style.lineHeight) || caret.offsetHeight;
  // The marker's box is its font's height, centred in the line: the line starts half the difference above it.
  const top = caret.offsetTop - (height - caret.offsetHeight) / 2;
  copy.remove();
  return { top, height };
}

/** The part of the window where the page's text can be read: under the bar, above the keyboard and any bottom bar. */
function unobstructed(scroller) {
  const viewport = window.visualViewport;
  const box = scroller.getBoundingClientRect();
  const bar = scroller.closest('.page')?.querySelector(':scope > .navbar');
  const top = Math.max(bar ? bar.getBoundingClientRect().bottom : box.top, viewport ? viewport.offsetTop : 0);
  const bottom = Math.min(box.bottom - parseFloat(getComputedStyle(scroller).paddingBottom),
    viewport ? viewport.offsetTop + viewport.height : innerHeight);
  return { top, bottom };
}

/** A scroll distance in whole pixels, rounded away from zero; a hundredth of a pixel or less is no distance. */
const outwards = distance => (distance > 0.01 ? Math.ceil(distance) : distance < -0.01 ? Math.floor(distance) : 0);

/** Scrolls the field and then its page just enough to bring the caret's line into the unobstructed area. */
export function keepCaretInView(field) {
  const scroller = field.closest('.page-content');
  if (!scroller || field.selectionEnd === null) return;
  const line = caretLine(field);
  // Lines fall on fractional pixels (17 px text at 1.4 is a 23.8 px line) while scroll offsets may be whole pixels, so
  // every scroll rounds outwards: a line is never left a fraction of a pixel under the bar or the keyboard.
  // Within the field first, as the browser would.
  const text = { top: field.scrollTop, bottom: field.scrollTop + field.clientHeight };
  if (line.top < text.top) field.scrollTop = Math.floor(line.top);
  else if (line.top + line.height > text.bottom) {
    field.scrollTop = Math.ceil(line.top + line.height - field.clientHeight);
  }
  // Then the page, and the field again if the page reaches its end first.
  for (const target of [scroller, field]) {
    const area = unobstructed(scroller);
    const top = field.getBoundingClientRect().top + field.clientTop + line.top - field.scrollTop;
    const delta = outwards(top < area.top ? top - area.top : Math.max(0, top + line.height - area.bottom));
    if (delta === 0) return;
    target.scrollTop += delta;
  }
}
