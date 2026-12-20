<script>
  import { MediaQuery } from 'svelte/reactivity';
  import { collectionTitle } from './collection.js';
  import { onMount } from 'svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { app, intervalLabel, openMenu, scope, setSidebar, showSection } from './processes.svelte.js';
  import { scopeLabel } from './process.js';
  import { rowLink } from './elements.js';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const drawer = new MediaQuery('(700px <= width < 900px) and (height >= 500px)');

  const sections = [['processes', 'Processes', 'list_bullet'], ['machine', 'This Machine', 'gauge']];

  // The sidebar is a Framework7 Panel, docked from 900 points and a drawer over the list below (decision 006).
  // framework7-svelte 9.4.0's Panel marks itself docked whenever the breakpoint changes, either way, and redraws that
  // class only after the next open or close: from docked back to a drawer it would stay on screen. So the Panel is
  // created on this element directly, and Framework7 alone owns its classes.
  let element;
  let panel = null;
  onMount(() => {
    f7ready(f7 => {
      panel = f7.panel.create({
        el: element,
        visibleBreakpoint: 900,
        backdropEl: '[data-testid=sidebar-scrim]',
        on: { close: () => { if (app.sidebarOpen) setSidebar(false); } },
      });
      if (app.sidebarOpen) panel.open(false);
    });
    return () => { panel?.destroy(); panel = null; };
  });
  $effect(() => {
    const open = app.sidebarOpen;
    if (!panel) return;
    if (open) panel.open();
    else panel.close();
  });
  let shown = $derived(app.wide || app.sidebarOpen);
</script>

{#snippet collapsed()}<span aria-hidden="true">Processes</span>{/snippet}

{#snippet closeSidebar()}
  <Link iconOnly id="sidebar-close" aria-label="Close sidebar" data-testid="sidebar-close" tabindex="0" onClick={() => setSidebar(false)}>
    <Icon aria-hidden="true" f7="chevron_left" />
  </Link>
{/snippet}

{#snippet heading()}
  <span class="processes-sidebar-title">
    {#if !app.compact}<span class="processes-tile processes-app-tile" aria-hidden="true"><Icon f7="waveform" /></span>{/if}
    <h2 id="sidebar-title" class="processes-heading" tabindex="-1" data-testid="sidebar-title">Processes</h2>
  </span>
{/snippet}

<div bind:this={element} id="sidebar" class="processes-sidebar panel panel-left panel-cover" data-testid="sidebar"
  inert={!shown || !!app.confirmation} role="navigation" aria-label="Processes sidebar">
  <View>
    <Page pageContent={false} withNavbarLarge={app.compact}>
      <Navbar left={drawer.current ? closeSidebar : undefined} large={app.compact}
        title={app.compact ? collapsed : heading} titleLarge={app.compact ? heading : undefined}
        {@attach app.compact ? collectionTitle : undefined} />
      <!-- The scope and refresh interval follow the sections, in the Tab order as on the card: a Toolbar would come first. -->
      <PageContent class="processes-sidebar-content">
        <nav aria-label="Sections">
          <List menuList={!app.compact} strong={app.compact} inset={app.compact} dividers={app.compact} class="processes-sections">
            {#each sections as [key, label, symbol] (key)}
              {@const selectedSection = !app.compact && app.section === key}
              <ListItem link noChevron={!app.compact} title={label} selected={selectedSection} onClick={() => showSection(key)}
                {@attach rowLink({ 'aria-current': selectedSection ? 'true' : 'false', 'data-testid': 'nav-' + key })}>
                {#snippet media()}<Icon aria-hidden="true" f7={symbol} />{/snippet}
              </ListItem>
            {/each}
          </List>
        </nav>
        <div class="processes-foot">
          {#if scopeLabel(scope())}
            <p class="processes-scope" data-testid="reading-scope">{scopeLabel(scope())}</p>
          {/if}
          <Link id="refresh-interval" aria-label={'Refresh interval: ' + intervalLabel()} aria-haspopup="menu"
            aria-expanded={app.menu?.kind === 'interval'} data-testid="refresh-interval" tabindex="0"
            onClick={event => openMenu('interval', event.currentTarget)}>
            <Icon aria-hidden="true" f7="arrow_clockwise" class="processes-foot-glyph" /><span>{intervalLabel()}</span>
          </Link>
        </div>
      </PageContent>
    </Page>
  </View>
</div>
