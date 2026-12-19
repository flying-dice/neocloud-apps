import { menu, action } from '../src/index.ts';

/**
 * A kit menu (NCMenu) from a plain description, for a bar button's or a button's pull-down:
 *   { title?, items: [item] } where an item is
 *   { title, symbol?, checked?, destructive?, disabled?, onselect } — an action, checked when it is the current choice
 *   { title, symbol?, subtitle?, items: [item], single? }           — a submenu (single: one of them is checked;
 *                                                                     subtitle: its current value, as iOS shows one)
 *   { inline: true, items: [item] }                                   — a group set apart by a separator
 */
export function buildMenu(spec) {
  const element = item => item.items
    ? menu({ title: item.title ?? '', subtitle: item.subtitle, image: item.symbol, options: [item.inline ? 'displayInline' : null, item.single ? 'singleSelection' : null].filter(Boolean),
        children: item.items.map(element) })
    : action({ title: item.title, subtitle: item.subtitle, image: item.symbol, identifier: item.id ?? item.title, state: item.checked ? 'on' : 'off',
        attributes: [item.destructive ? 'destructive' : null, item.disabled ? 'disabled' : null].filter(Boolean),
        handler: () => item.onselect?.() });
  return menu({ title: spec.title ?? '', options: spec.single ? ['singleSelection'] : [], children: spec.items.map(element) });
}
