// A one-line name shortened in its middle, as the prototype's `.truncationMode(.middle)` draws it ("staging-dat…example.com"),
// so both ends of a service or account stay readable. CSS can only cut a line at its end, so the text is fitted here: the
// element holds the shortened text and its `title` the whole name (what a pointer's tooltip and the spec read).

const canvas = document.createElement('canvas').getContext('2d');

function fit(element: HTMLElement, text: string): void {
  element.textContent = text;
  element.title = text;
  const width = element.clientWidth;
  if (!canvas || !width || element.scrollWidth <= width) return;
  const style = getComputedStyle(element);
  canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const characters = [...text];
  let keep = characters.length;
  let shown = text;
  while (keep > 1 && canvas.measureText(shown).width > width) {
    keep--;
    const head = Math.ceil(keep / 2);
    shown = characters.slice(0, head).join('') + '…' + characters.slice(characters.length - (keep - head)).join('');
  }
  element.textContent = shown;
}

/** `<span {@attach middle(name)}>`: the name, shortened in its middle to fit the span's width. */
export function middle(text: string) {
  return (element: HTMLElement) => {
    let frame = 0;
    const update = () => fit(element, text);
    // Fitting changes the element's text, not its box: watch the box, a frame later, so a resize never loops.
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); });
    observer.observe(element);
    void document.fonts.ready.then(update);
    update();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  };
}
