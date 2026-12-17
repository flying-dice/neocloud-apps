/** The Skill actions menus: one entry per opening of a Framework7 Popover, kept until Framework7 has closed it. App.svelte
 *  draws them as direct children of the Framework7 App, where Framework7 opens its popovers. */
export const menus = $state({ list: [] });

let openings = 0;

// Escape closes an open menu wherever focus is, and one still on its way, pressed before Framework7 could open it.
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  for (const menu of menus.list) if (!menu.dismissed) menu.close = true;
}, true);

/** Opens the menu beside target, unless one is already open. */
export function openMenu(target) {
  if (menus.list.some(menu => !menu.dismissed)) return;
  menus.list.push({ key: ++openings, target, dismissed: false, close: false });
}

/** Asks every open menu to close: the button it opened from went, or what it offers changed. */
export function closeMenus() {
  for (const menu of menus.list) menu.close = true;
}

export function forgetMenu(key) {
  menus.list = menus.list.filter(menu => menu.key !== key);
}
