<script lang="ts">
  import { dockerTitle, problemOf, sentence, serverState, switchDisabled, upstreamList, wantedOn } from './model.ts';
  import { app, load, offers, openPage, retry, setLogEveryQuestion, setOn, showNames } from './store.svelte.ts';
  import ProblemRow from './ProblemRow.svelte';
  import RowLabel from './RowLabel.svelte';
  import { switchedOn } from './field.ts';
  import type { Page } from './types.ts';

  // The DNS page, as a page of iOS 18 Settings: the server's switch with its state in words, a group that says why when
  // it is wanted on but not answering, the places (Names, Log), then the settings, each with its value. `wide`: the
  // iPad's places column, where the open place stays highlighted.
  let { wide }: { wide: boolean } = $props();

  const board = $derived(app.board);
  const state = $derived(board ? serverState(board.server, app.changing) : null);
  const problem = $derived(board && state ? problemOf(state, board.server) : null);
  const words = $derived(board && state ? sentence(state, board.settings.port) : '');
  const nameCount = $derived(new Set((board?.records ?? []).map(record => record.name)).size);
  const upstreamCount = $derived(board ? upstreamList(board).length : 0);
  const unavailable = $derived(state?.kind === 'unavailable');
  const current = (place: 'names' | Page) => {
    if (!wide) return undefined;
    const open = app.open?.kind === 'page' ? app.open.page : 'names';
    return open === place || undefined;
  };
  /** A switch row's switch (the shell's, in the row) is named by the row's title. */
  const labelledBy = (id: string) => (row: HTMLElement) => {
    const name = () => row.querySelector(':scope > nc-switch')?.setAttribute('aria-labelledby', id);
    name();
    const watch = new MutationObserver(name);
    watch.observe(row, { childList: true });
    return () => watch.disconnect();
  };
</script>

<nc-screen title="DNS" data-screen="dns" data-testid="dns-page">
  {#if board && state}
    <nc-list>
      <nc-section footer={unavailable ? 'This host can’t run the DNS server. Your names and settings are kept here, ready for a host that can.' : undefined}>
        <nc-row accessory="switch" {@attach switchedOn(wantedOn(state))} disabled={switchDisabled(state) || !offers('control') || undefined}
          aria-label={`DNS Server, ${words}`} data-testid="server" {@attach labelledBy('server-title')}
          onchange={(event: CustomEvent<{ on: boolean }>) => setOn(event.detail.on)}>
          <RowLabel symbol="server.rack" tile="systemGreen" title="DNS Server" subtitle={words} inset={10} id="server-title" />
        </nc-row>
      </nc-section>
      {#if problem}
        <nc-section footer={problem.note ?? undefined}>
          <ProblemRow {problem} />
          {#if problem.choosesDocker}
            <nc-row text="Choose Docker" action data-testid="choose-docker" onselect={() => openPage('docker')}></nc-row>
          {:else}
            <nc-row text="Retry" action disabled={!offers('control') || undefined} data-testid="retry" onselect={retry}></nc-row>
          {/if}
        </nc-section>
      {/if}
      <nc-section>
        <nc-row accessory="chevron" current={current('names')} data-testid="place-names" onselect={showNames}>
          <RowLabel symbol="globe" tile="systemTeal" title="Names" value={String(nameCount)} />
        </nc-row>
        <nc-row accessory="chevron" current={current('log')} data-testid="place-log" onselect={() => openPage('log')}>
          <RowLabel symbol="doc.text" tile="systemGray" title="Log" />
        </nc-row>
      </nc-section>
      <nc-section header="Settings" footer={unavailable ? 'Kept for when this host can run the server.'
        : 'Changing a setting while the server is on makes it again with the new settings.'}>
        <nc-row accessory="chevron" current={current('port')} data-testid="place-port" onselect={() => openPage('port')}>
          <RowLabel symbol="number" tile="systemBlue" title="Port" value={String(board.settings.port)} />
        </nc-row>
        <nc-row accessory="chevron" current={current('upstream')} data-testid="place-upstream" onselect={() => openPage('upstream')}>
          <RowLabel symbol="link" tile="systemIndigo" title="Upstream Servers" value={upstreamCount ? String(upstreamCount) : 'None'} />
        </nc-row>
        <nc-row accessory="switch" {@attach switchedOn(board.settings.log_every)} aria-label="Log Every Question" data-testid="log-every"
          {@attach labelledBy('log-every-title')} onchange={(event: CustomEvent<{ on: boolean }>) => setLogEveryQuestion(event.detail.on)}>
          <RowLabel symbol="text.alignleft" tile="systemOrange" title="Log Every Question" id="log-every-title" />
        </nc-row>
        <!-- Where no server can run there is no Docker to choose; the choice is kept for a host that can. -->
        {#if !unavailable}
          <nc-row accessory="chevron" current={current('docker')} data-testid="place-docker" onselect={() => openPage('docker')}>
            <RowLabel symbol="shippingbox" tile="systemBlue" title="Docker" value={dockerTitle(board.server)} />
          </nc-row>
        {/if}
      </nc-section>
    </nc-list>
  {:else if app.failed}
    <nc-content-unavailable-view class="fill" image="exclamationmark.triangle" text="DNS Didn’t Load"
      secondary-text="The node didn’t answer. Check your connection, then try again." button-title="Try Again" button-style="gray"
      onbuttonTapped={load}></nc-content-unavailable-view>
  {:else}
    <nc-content-unavailable-view class="fill" configuration="loading" text="Loading"></nc-content-unavailable-view>
  {/if}
</nc-screen>

<style>
  /* The screen's whole height under the bar, so the view sits in its middle, as SwiftUI centres ContentUnavailableView. */
  .fill { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 24px); }
</style>
