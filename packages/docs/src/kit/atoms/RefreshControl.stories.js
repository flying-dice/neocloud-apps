import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { panel, appearanceOf } from '../../frames.js';

const SERVERS = ['api-1.staging', 'api-2.staging', 'db-primary', 'db-replica', 'cache', 'worker-1', 'worker-2', 'gateway'];
const scroller = (control) => html`<div style="height:320px;overflow-y:auto;display:flex;flex-direction:column;border-radius:10px;background:var(--ui-color-secondary-system-grouped-background)">
  ${control}
  ${SERVERS.map((name, i) => html`<div style="padding:11px 16px;${i ? 'border-top:0.5px solid var(--ui-color-separator)' : ''}"><ui-label text=${name}></ui-label></div>`)}</div>`;
const frame = (content, context) => panel(content, { appearance: appearanceOf(context), align: 'stretch' });

/**
 * `<ui-refresh-control>`: UIRefreshControl, pull to refresh. Put it first inside the element that scrolls; pulling down
 * from the top reveals the spinner, and letting go past the threshold starts a refresh. Fetch, then call
 * `endRefreshing()`. Use it for content that changes on a server (a list of containers, a mailbox), not for local data.
 *
 * | Attribute or method | |
 * | --- | --- |
 * | `attributed-title` | a line of text shown under the spinner while pulling ("Pull to refresh servers") |
 * | `beginRefreshing()` | show the spinner from code (a refresh the app started); fires nothing |
 * | `endRefreshing()` | hide it when the fetch is done |
 * | `isRefreshing` | whether it is refreshing |
 *
 * Event: `valueChanged` when the person pulls far enough to refresh.
 *
 * ```js
 * control.addEventListener('valueChanged', async () => { await reloadServers(); control.endRefreshing(); });
 * ```
 */
export default {
  title: 'UI Kit/Atoms/RefreshControl',
  tags: ['autodocs'],
};

/** At rest the control takes no space; pull the list down to refresh it. */
export const AtRest = {
  render: (args, context) => frame(scroller(html`<ui-refresh-control attributed-title="Pull to refresh servers"
    @valueChanged=${(e) => setTimeout(() => e.target.endRefreshing(), 1500)}></ui-refresh-control>`), context),
};

/** Refreshing: the spinner holds the list down until `endRefreshing()`. */
export const Refreshing = {
  render: (args, context) => frame(scroller(html`<ui-refresh-control ${ref((el) => el?.beginRefreshing())}></ui-refresh-control>`), context),
};
