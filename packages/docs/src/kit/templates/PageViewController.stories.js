import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<nc-page-view-controller>`: NCPageViewController in its scroll style, pages the person swipes between (an
 * onboarding flow, a photo viewer, the days of a calendar). Its pages are elements; a `dataSource` says which page
 * comes before and after each, and `setViewControllers([page])` shows one. With `presentationCount` and
 * `presentationIndex` on the data source it shows a page control: white dots, as UIKit's, in a 24 pt strip under the
 * pages on the controller's own background, so give the controller a background they show on.
 *
 * **In an app** there is no shell element for paging: use this one, as a whole screen or inside an `<nc-screen>`
 * (give it a height there). Keep paging for content that is a sequence; a list of places belongs in an `<nc-list>`.
 *
 * | Attribute | |
 * | --- | --- |
 * | `transition-style` | scroll (pageCurl falls back to scroll) |
 * | `navigation-orientation` | horizontal (default) or vertical |
 * | `inter-page-spacing` | points between pages while swiping |
 *
 * Properties: `dataSource` ({ viewControllerBefore(page), viewControllerAfter(page), presentationCount?(),
 * presentationIndex?() }), `delegate` ({ willTransitionTo(pages), didFinishAnimating(finished, previous, completed) }),
 * `viewControllers` (the page shown). Method: `setViewControllers(pages, direction, animated, completion)`.
 *
 * No DOM events: the delegate hears the transitions.
 */
export default {
  title: 'NC Kit/Templates/PageViewController',
  tags: ['autodocs'],
  parameters: { ...screenStory, docs: { ...screenStory.docs } },
  globals: screenGlobals,
};

/** Pages from the children (once they are rendered): a data source over them in order, one of them shown. */
const pageThrough = (start) => (controller) => {
  if (controller) queueMicrotask(() => showPages(controller, start));
};
const showPages = (controller, start) => {
  const pages = [...controller.children];
  let current = start;
  controller.dataSource = {
    viewControllerBefore: (page) => pages[pages.indexOf(page) - 1] ?? null,
    viewControllerAfter: (page) => pages[pages.indexOf(page) + 1] ?? null,
    presentationCount: () => pages.length,
    presentationIndex: () => current,
  };
  controller.delegate = { didFinishAnimating: () => { current = pages.indexOf(controller.viewControllers[0]); } };
  controller.setViewControllers([pages[start]], 'forward', false);
};

const page = (symbol, title, text) => html`
  <div style="display:grid;place-content:center;justify-items:center;gap:12px;padding:32px;text-align:center">
    <nc-image-view image=${symbol} point-size="64" tint-color="white"></nc-image-view>
    <nc-label font="title1.emphasized" text-color="white" text=${title}></nc-label>
    <nc-label font="body" text-color="white" number-of-lines="0" text-alignment="center" text=${text}></nc-label>
  </div>`;

const welcome = html`
  ${page('square.grid.2x2', 'Your apps, one place', 'Every NeoCloud app opens from the Home Screen, on any device.')}
  ${page('server.rack', 'Deploy to your servers', 'Connect a server once, then deploy apps to it from Pages and Services.')}
  ${page('key', 'Secrets stay in Keychain', 'Apps ask Keychain for a secret; only Keychain can read them.')}`;

/** An onboarding flow, as a whole screen: swipe sideways between the pages. */
export const Onboarding = {
  render: (args, context) => screen(html`
    <nc-page-view-controller style="display:block;height:100%;background:var(--nc-color-system-indigo)" ${ref(pageThrough(0))}>${welcome}</nc-page-view-controller>`, { appearance: appearanceOf(context) }),
};

/** Shown at a later page: `setViewControllers([pages[2]])`. The page control follows `presentationIndex`. */
export const LastPage = {
  render: (args, context) => screen(html`
    <nc-page-view-controller style="display:block;height:100%;background:var(--nc-color-system-indigo)" ${ref(pageThrough(2))}>${welcome}</nc-page-view-controller>`, { appearance: appearanceOf(context) }),
};
