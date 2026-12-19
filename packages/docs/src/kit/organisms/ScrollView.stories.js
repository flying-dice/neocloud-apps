import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { panel, appearanceOf } from '../../frames.js';

/**
 * `<ui-scroll-view>`: UIScrollView, a region that scrolls its children, with UIKit's thin scroll indicators. A screen
 * (`<nc-screen>`) already scrolls its content, under its bar, so an app doesn't wrap a screen in one. Use it for a
 * part of a screen that scrolls on its own: a horizontal shelf of cards, pages the person swipes between, a wide
 * table or a large image in a fixed frame. Give it a size (a width for a shelf, a height for a vertical region).
 *
 * | Attribute | |
 * | --- | --- |
 * | `paging-enabled` | stops on whole pages (each child the size of the scroll view) |
 * | `scroll-enabled="false"` | doesn't scroll |
 * | `directional-lock-enabled` | a drag scrolls one axis at a time |
 * | `shows-horizontal-scroll-indicator="false"` | hides the horizontal indicator |
 * | `shows-vertical-scroll-indicator="false"` | hides the vertical indicator |
 *
 * Properties: `contentOffset` ({ x, y }), `contentSize` ({ width, height }: by default its content's), `contentInset`
 * ({ top, left, bottom, right }), `isDragging`, `isDecelerating`, `currentPage`, and `delegate`, an object with any of
 * UIScrollViewDelegate's methods (`scrollViewDidScroll`, `scrollViewWillBeginDragging`, `scrollViewWillEndDragging`,
 * `scrollViewDidEndDragging`, `scrollViewWillBeginDecelerating`, `scrollViewDidEndDecelerating`,
 * `scrollViewDidEndScrollingAnimation`), each passed the scroll view.
 *
 * Methods: `setContentOffset({ x, y }, animated)`, `scrollRectToVisible({ origin, size }, animated)`,
 * `flashScrollIndicators()`.
 */
export default {
  title: 'UI Kit/Organisms/ScrollView',
  tags: ['autodocs'],
};

const notebooks = [
  ['Release Notes', 'blue', '12 pages'],
  ['Runbooks', 'orange', '8 pages'],
  ['Incidents', 'red', '5 pages'],
  ['Design Reviews', 'purple', '14 pages'],
  ['Onboarding', 'green', '6 pages'],
];

const card = ([title, color, count], width = 150, style = '') => html`<div style="${style};flex:none;width:${width}px;box-sizing:border-box;padding:12px;border-radius:12px;background:var(--ui-color-secondary-system-grouped-background)">
  <div style="height:72px;border-radius:8px;background:var(--ui-color-system-${color})"></div>
  <div style="font:600 15px/20px var(--ui-font-family, system-ui);color:var(--ui-color-label);margin-top:8px">${title}</div>
  <div style="font:13px/18px var(--ui-font-family, system-ui);color:var(--ui-color-secondary-label)">${count}</div>
</div>`;

/** A shelf of notebooks that scrolls sideways inside a screen. */
export const HorizontalShelf = {
  render: (args, context) => panel(html`
    <ui-scroll-view style="width:370px" shows-vertical-scroll-indicator="false">
      <div style="display:flex;gap:12px;width:max-content">${notebooks.map((n) => card(n))}</div>
    </ui-scroll-view>`, { appearance: appearanceOf(context) }),
};

/**
 * Pages the person swipes between, one at a time, a page control under them following along through the delegate.
 * Each page is a child of the scroll view as wide as it, side by side, so the scroll view can stop on each.
 */
export const Paging = {
  render: (args, context) => {
    let dots = null;
    // Side by side with no space between them (white-space: nowrap on the scroll view, no text between the pages).
    const pages = notebooks.slice(0, 3).map((n) => card(n, 370, 'display:inline-block;vertical-align:top;white-space:normal'));
    const delegate = { scrollViewDidScroll: (view) => { if (dots) dots.currentPage = view.currentPage.x; } };
    return panel(html`
      <ui-scroll-view paging-enabled style="width:370px;white-space:nowrap" shows-horizontal-scroll-indicator="false" .delegate=${delegate}>${pages}</ui-scroll-view>
      <ui-page-control number-of-pages="3" current-page="0" ${ref((el) => { dots = el ?? null; })}></ui-page-control>`,
    { appearance: appearanceOf(context), align: 'center' });
  },
};

/** A log in a fixed-height region, scrolled in code to its latest line, its indicator flashed to show there is more above. */
export const ScrolledInCode = {
  render: (args, context) => panel(html`
    <ui-scroll-view style="width:370px;height:240px;border-radius:12px;background:var(--ui-color-secondary-system-grouped-background)"
      ${ref((view) => view && requestAnimationFrame(() => { view.setContentOffset({ x: 0, y: view.contentSize.height - view.boundsSize.height }, false); view.flashScrollIndicators(); }))}>
      <div style="padding:12px 16px;font:15px/22px var(--ui-font-family, system-ui);color:var(--ui-color-label)">
        ${['09:12 Deploy of release 2.4.1 started', '09:13 Image pulled (212 MB)', '09:13 Health check passed on web-01', '09:14 Health check passed on web-02',
          '09:14 Traffic moved to the new release', '09:15 Old containers stopped', '09:15 Deploy finished in 3 min', '09:30 CPU back to 12%',
          '10:02 Certificate check passed', '10:45 Backup of db-01 finished', '11:20 Disk usage at 61%', '12:00 Nightly report queued']
          .map((line) => html`<div>${line}</div>`)}
      </div>
    </ui-scroll-view>`, { appearance: appearanceOf(context) }),
};
