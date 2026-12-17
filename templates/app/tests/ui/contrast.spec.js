import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { compile } from 'svelte/compiler';

// The shared frame and collection controls under Increase Contrast. The starter's pages don't render the toolbar or
// the search field, so this compiles their styles and checks what each control's colours resolve to.
const src = new URL('../../src/', import.meta.url);
const styles = async () => [
  await readFile(new URL('../../../../packages/ui/ios.css', import.meta.url), 'utf8'),
  ...await Promise.all(['CollectionSearch.svelte', 'CollectionToolbar.svelte', 'EmptyState.svelte'].map(async file =>
    compile(await readFile(new URL(file, src), 'utf8'), { filename: file, css: 'external' }).css?.code ?? '')),
].join('\n');

// A text colour no rule uses, standing in for Framework7's, so each control shows whether it follows the text.
const TEXT = 'rgb(1, 2, 3)';
const resolved = page => page.evaluate(() => {
  const value = (selector, property) => {
    const style = getComputedStyle(document.querySelector(selector));
    return property.startsWith('--') ? style.getPropertyValue(property).trim() : style[property];
  };
  return {
    caption: value('.nc-count', 'color'),
    placeholder: value('.nc-search', '--f7-searchbar-placeholder-color'),
    edge: value('.nc-collection-toolbar', '--nc-edge'),
    empty: value('.nc-empty', 'color'),
  };
});

for (const appearance of ['light', 'dark']) {
  test(`${appearance} controls take the text colour under Increase Contrast`, async ({ page }) => {
    await page.setContent(`<html class="ios ${appearance === 'dark' ? 'dark' : ''}">
      <head><style>:root { --f7-text-color: ${TEXT}; }</style><style>${await styles()}</style></head>
      <body><p class="nc-count">4 items</p><div class="nc-search"></div><div class="toolbar nc-collection-toolbar"></div>
      <div class="block nc-empty"></div></body></html>`);

    await page.emulateMedia({ colorScheme: appearance, contrast: 'no-preference' });
    const normal = await resolved(page);
    for (const [control, colour] of Object.entries(normal)) expect(colour, control).not.toBe(TEXT);

    await page.emulateMedia({ colorScheme: appearance, contrast: 'more' });
    expect(await resolved(page)).toEqual({ caption: TEXT, placeholder: TEXT, edge: TEXT, empty: TEXT });
  });
}
