<script>
  import { MediaQuery } from 'svelte/reactivity';
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import SessionControls from './components/organisms/SessionControls.svelte';
  import { elements, jumpToLatest, newSession, openActions, openInfo, pressKey, retry, start, ui, usable } from './terminal.svelte.js';
  import Menu from './Menu.svelte';
  import Sheet from './Sheet.svelte';

  const compact = new MediaQuery('(width < 700px)');
  onMount(start);
</script>

<!-- The shared iOS theme follows the device appearance. The session sheet opens directly under App. -->
<F7App theme="ios" darkMode="auto" navbar={{ iosCenterTitle: false }}
  popup={{ closeOnEscape: false }} dialog={{ closeByBackdropClick: false }}>
  <!-- While the Session sheet or a confirmation is open, the window behind it is inert, as a modal dialog makes it. -->
  <main class="tm-workspace" inert={!!(ui.info || ui.confirming)} data-testid="terminal-workspace">
    <Page pageContent={false} class="tm-page" aria-labelledby="terminal-title">
      {#snippet heading()}
        <h1 id="terminal-title" class="tm-title" data-testid="terminal-title">Terminal</h1>
      {/snippet}
      {#snippet sessionInfo()}
        <Link role="button" iconOnly id="terminal-session-info" class="tm-round" aria-label="Session" aria-haspopup="dialog"
          data-testid="terminal-session-info" onclick={event => openInfo(event.currentTarget)}>
          <Icon f7="info" aria-hidden="true" data-testid="terminal-session-info-icon" />
        </Link>
      {/snippet}
      <Navbar outline={false} class="tm-bar" data-testid="terminal-toolbar"
        title={compact.current ? heading : undefined} left={compact.current ? sessionInfo : heading}>
        {#snippet right()}
          {#if !compact.current}{@render sessionInfo()}{/if}
          <Link role="button" iconOnly class="tm-round" aria-label="New Session" data-testid="terminal-new-session"
            disabled={ui.state === 'starting'} onclick={newSession}>
            <Icon f7="plus" aria-hidden="true" data-testid="terminal-new-session-icon" />
          </Link>
          <Link role="button" iconOnly class="tm-round" aria-label="More" aria-haspopup="menu" aria-expanded={ui.menu ? 'true' : 'false'}
            data-testid="terminal-more" onclick={event => openActions(event.currentTarget)}>
            <Icon f7="ellipsis" aria-hidden="true" data-testid="terminal-more-icon" />
          </Link>
        {/snippet}
      </Navbar>

      <div class="tm-stack">
        <div bind:this={elements.screen} class="tm-screen" data-testid="terminal-screen">
          <div bind:this={elements.canvas} class="tm-canvas" aria-label="Terminal output" data-testid="terminal-canvas"></div>
          {#if ui.latest}
            <Button type="button" fill round small class="tm-latest" data-testid="terminal-latest" onclick={jumpToLatest}>
              <Icon f7="arrow_down" aria-hidden="true" />Latest
            </Button>
          {/if}
        </div>

        <SessionControls state={ui.state} message={ui.message} usable={usable()} ctrl={ui.ctrl}
          onpress={pressKey} onRetry={retry} onRestart={newSession} />
      </div>
    </Page>
  </main>

  {#if ui.menu}
    {#key ui.menu.key}<Menu menu={ui.menu} />{/key}
  {/if}
  {#if ui.sheet}
    {#key ui.sheet.key}<Sheet sheet={ui.sheet} />{/key}
  {/if}
  <div class="tm-visually-hidden" role="status" data-testid="terminal-announcement">{ui.announcement}</div>
</F7App>
