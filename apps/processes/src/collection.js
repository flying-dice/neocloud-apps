import { f7ready } from 'framework7-svelte/shared/f7.js';

// A routed View sets this up on pageInit. Static panes own their Page and
// enable the same Framework7 behaviour while its large title is mounted.
export function collectionTitle(navbar) {
  let dispose;
  let active = true;
  f7ready(f7 => {
    const page = navbar.closest('.page');
    if (!active || !page || page.f7DetachNavbarScrollHandlers) return;
    f7.navbar.initNavbarOnScroll(page, navbar, false, true, false);
    const detach = page.f7DetachNavbarScrollHandlers;
    dispose = () => {
      if (page.f7DetachNavbarScrollHandlers !== detach) return;
      detach();
      if (navbar.classList.contains('navbar-large-collapsed')) f7.navbar.expandLargeTitle(navbar);
      // Rotation can switch to an inline title partway through a scroll.
      navbar.querySelector('.navbar-inner > .title')?.style.removeProperty('opacity');
    };
  });
  return () => {
    active = false;
    dispose?.();
  };
}
