/** Scroll listener: while an app is in front (the root's `covered` class), nothing may scroll the page behind the
 *  windows (focus moving into an iframe): put it back. On the Home Screen the page scrolls as any page. */
export function pinScroll(event) {
  if (!document.documentElement.classList.contains('covered')) return;
  const target = event.currentTarget === window ? document.scrollingElement : event.currentTarget;
  target.scrollTop = pinned.top;
  target.scrollLeft = 0;
}

/** Where the page was when an app came in front. */
const pinned = { top: 0 };
export function pinAt(top) { pinned.top = top; }
