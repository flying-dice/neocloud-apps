/** Scroll listener: if anything scrolls the desktop (focus moving into an iframe), put it back. */
export function pinScroll(event) {
  event.currentTarget.scrollTop = 0;
  event.currentTarget.scrollLeft = 0;
}
