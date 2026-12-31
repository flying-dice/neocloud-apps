<script lang="ts">
  import ItemBar from './ItemBar.svelte';
  import { dockerValue } from './model.ts';
  import { app, openSetting } from './store.svelte.ts';

  // The server's settings, as a Settings page of values: each a row with its value in grey and a chevron, as iOS 18
  // Wi-Fi's Configure IP and Configure Proxy, opening its own page with Save in the bar (decision 008). On iPad in the
  // item column beside the list (decision 007).
</script>

<nc-screen title="Settings" data-screen="settings" data-testid="settings">
  <ItemBar />
  {#if app.load === 'unavailable'}
    <nc-content-unavailable-view class="centered" image="globe" text="Hosting Unavailable" secondary-text={app.unavailable}></nc-content-unavailable-view>
  {:else if app.server}
    <nc-list>
      <nc-section footer="Every hostname is served on this port. At 80, addresses are plain names, like blog.home.">
        <nc-row text="Port for Hostnames" value={String(app.server.sharedPort)} accessory="chevron" data-testid="setting-port"
          current={(!app.compact && app.setting?.kind === 'port') || undefined} onselect={() => openSetting('port')}></nc-row>
      </nc-section>
      <nc-section footer="The server is one container on this Docker. It’s removed when no site is on, and rebuilt whenever anything changes.">
        <nc-row text="Docker" value={dockerValue(app.server)} accessory="chevron" data-testid="setting-docker"
          current={(!app.compact && app.setting?.kind === 'docker') || undefined} onselect={() => openSetting('docker')}></nc-row>
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  /* As the log's and the sites' empty states: the whole height under the bar, 10 pt higher without a button. */
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 20px); }
</style>
