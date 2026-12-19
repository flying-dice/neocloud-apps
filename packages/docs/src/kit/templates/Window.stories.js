import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-window>`: UIWindow with its scene and screen, the root of everything an app shows. It sets the traits every
 * element below reads (the idiom, light or dark, the size classes, the display scale, the layout direction), the safe
 * areas (as `--ui-safe-area-top` and the others), and holds presentations (sheets, alerts, popovers). It is the key
 * window for keyboard shortcuts and undo.
 *
 * **In an app, use `<nc-app>`**, which is this element: it is the app's page window (it fills the page), takes the
 * idiom from the device, tints with systemBlue and keeps the status bar strip and Safari's bars in the colour of the
 * app's own bar. Every story of a whole screen here is drawn in one, so this page shows its traits rather than a
 * second window. Use the raw `<ui-window>` only for a window that is not the page: a device-sized preview of a screen
 * (`device="iPhone 16 Pro"`), or a component in a document, as the panels of these docs are.
 *
 * | Attribute | |
 * | --- | --- |
 * | `user-interface-idiom` | phone or pad (pad by default; `<nc-app>` reads the device) |
 * | `user-interface-style` | light, dark or unspecified (follows the system, live) |
 * | `tint-color` | the colour of buttons and selected things (systemBlue in `<nc-app>`) |
 * | `device` | a device name ("iPhone 16 Pro", "iPad Pro 13-inch (M4)"…): the window takes its size and metrics |
 * | `orientation` | portrait or landscape (with `device`) |
 * | `layout-direction` | leftToRight or rightToLeft |
 * | `page` | this is the page's own window, though it is not a child of `<body>` (a framework's mount point). `<nc-app>` sets it |
 * | `shows-status-bar`, `shows-home-indicator`, `draws-system-chrome` | `"false"`: no status bar or home indicator drawn (a page window draws none: the system's own show) |
 * | `status-bar-style` | default, lightContent or darkContent |
 * | `system-bars` | `"manual"`: leave theme-color and Safari's edge colours alone |
 *
 * **The page window.** A window with no `device` that is `<body>`'s child, or has `page`, is the app's screen: it is
 * fixed to the viewport, the browser's safe areas apply, the system draws the status bar, home indicator and keyboard,
 * the page doesn't zoom or inflate its text, and the window follows the visible viewport when the keyboard opens.
 *
 * Size classes follow UIKit: a pad window is regular width from 678 pt; a phone is compact except in landscape from
 * 896 pt wide. No events of its own.
 */
export default {
  title: 'UI Kit/Templates/Window',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

const TRAITS = [
  ['Idiom', (t) => t.userInterfaceIdiom],
  ['Appearance', (t) => t.userInterfaceStyle],
  ['Width Size Class', (t) => t.horizontalSizeClass],
  ['Height Size Class', (t) => t.verticalSizeClass],
  ['Display Scale', (t) => `${t.displayScale}×`],
  ['Layout Direction', (t) => t.layoutDirection],
];

/** Fills each trait row from the window's own trait collection, once the window has laid itself out. */
const readTraits = (list) => {
  if (!list) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const window = list.closest('nc-app');
    if (!window) return;
    for (const row of list.querySelectorAll('[data-trait]')) {
      const [, read] = TRAITS[Number(row.dataset.trait)];
      row.secondaryText = String(read(window.traitCollection));
    }
    const page = list.querySelector('[data-page]');
    if (page) page.secondaryText = window.isScreenWindow ? 'Yes' : 'No';
    const safe = list.querySelector('[data-safe]');
    if (safe) safe.secondaryText = getComputedStyle(window).getPropertyValue('--ui-safe-area-top').trim() || '0px';
  }));
};

/** The window's traits, read from it: what every element in the app adapts to. */
export const Traits = {
  render: (args, context) => screen(html`
    <ui-navigation-controller standard-appearance="default" scroll-edge-appearance="default">
      <ui-view-controller title="Window" view-background-color="systemGroupedBackground">
        <ui-collection-view list-appearance="insetGrouped" scrolls="false" ${ref(readTraits)}>
          <ui-list-section header="Traits">
            ${TRAITS.map(([name], index) => html`<ui-collection-view-list-cell configuration="valueCell" text=${name} data-trait=${index} selectable="false"
              ?separator-hidden=${index === TRAITS.length - 1}></ui-collection-view-list-cell>`)}
          </ui-list-section>
          <ui-list-section header="Screen" footer="The page's own window: the system draws the status bar, home indicator and keyboard, and the safe areas are the browser's.">
            <ui-collection-view-list-cell configuration="valueCell" text="Page Window" data-page selectable="false"></ui-collection-view-list-cell>
            <ui-collection-view-list-cell configuration="valueCell" text="Top Safe Area" data-safe selectable="false" separator-hidden></ui-collection-view-list-cell>
          </ui-list-section>
        </ui-collection-view>
      </ui-view-controller>
    </ui-navigation-controller>`, { appearance: appearanceOf(context) }),
};
