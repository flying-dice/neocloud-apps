// Keeps the line being typed in the editor in view when the software keyboard shrinks the editor (Editor.svelte).
// Browsers scroll a textarea to its caret as a person types, but not when the textarea itself gets shorter.

// The mirror copies everything that decides where the field's text wraps; it is always a border-box of the field's
// full width, whatever box-sizing the field uses.
const MIRRORED = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth',
  'borderBottomWidth', 'borderLeftWidth', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch',
  'lineHeight', 'letterSpacing', 'wordSpacing', 'textTransform', 'textIndent', 'tabSize', 'whiteSpace', 'overflowWrap',
  'wordBreak'];

/** The caret's line in field, from the top of its text (before the field's own scrolling), in CSS pixels. A textarea
 *  has no caret geometry API, so a hidden copy of its text up to the caret is laid out at the field's width. */
function caretLine(field) {
  const style = getComputedStyle(field);
  const copy = document.createElement('div');
  for (const property of MIRRORED) copy.style[property] = style[property];
  Object.assign(copy.style, {
    position: 'absolute', top: '0', left: '-9999px', visibility: 'hidden', overflow: 'hidden', height: 'auto',
    boxSizing: 'border-box', width: field.getBoundingClientRect().width + 'px', borderStyle: 'solid',
    borderColor: 'transparent',
  });
  copy.textContent = field.value.slice(0, field.selectionEnd);
  const caret = document.createElement('span');
  caret.textContent = '​';
  copy.append(caret);
  document.body.append(copy);
  const height = parseFloat(style.lineHeight) || caret.offsetHeight;
  // The marker's box is its font's height, centred in the line: the line starts half the difference above it.
  const top = caret.offsetTop - (height - caret.offsetHeight) / 2;
  copy.remove();
  return { top, height };
}

/** Scrolls field just enough to show the caret's line inside it, in whole pixels rounded outwards. */
export function keepCaretInField(field) {
  if (document.activeElement !== field || field.selectionEnd === null) return;
  const line = caretLine(field);
  const visible = { top: field.scrollTop, bottom: field.scrollTop + field.clientHeight };
  if (line.top < visible.top) field.scrollTop = Math.floor(line.top);
  else if (line.top + line.height > visible.bottom) field.scrollTop = Math.ceil(line.top + line.height - field.clientHeight);
}
