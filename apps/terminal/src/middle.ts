// A title on one line, cut in the middle when it doesn't fit, so the folder at its end stays (decisions/008), as iOS
// cuts a file's name in Files. CSS only cuts the end, so the text is measured in the element's own font.
const context = document.createElement('canvas').getContext('2d');

/** Shows `text` in the element, cut in the middle to the element's width; keeps it so as the width changes. */
export function middleCut(text: string) {
  return (element: HTMLElement) => {
    const fit = () => {
      const width = element.clientWidth;
      const style = getComputedStyle(element);
      if (!context || !width) { element.textContent = text; return; }
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const fits = (value: string) => context.measureText(value).width <= width;
      if (fits(text)) { element.textContent = text; return; }
      // The most characters kept, half from each end.
      let low = 0, high = text.length;
      const cut = (keep: number) => text.slice(0, Math.ceil(keep / 2)) + '…' + text.slice(text.length - Math.floor(keep / 2));
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (fits(cut(mid))) low = mid; else high = mid - 1;
      }
      element.textContent = cut(low);
    };
    element.setAttribute('aria-label', text);
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    fit();
    return () => observer.disconnect();
  };
}
