<script>
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { collectionTitle } from './collection.js';

  /** A pane's Framework7 Navbar, drawn as each card draws it. Phone collections use large titles, with the collapsed title
   *  between round glass bar buttons: Framework7's iOS bar, its `left` and `right` sides and its title. On the iPad card
   *  the panes' titles sit at their leading edge with plain bar buttons beside them, and the list's count under its
   *  title: the bar holds them in its own row, which Framework7 leaves where it is (it centres only its `.title`).
   *  `left` and `right` are snippets of bar buttons; an absent side draws nothing. */
  let { compact, heading, collection = undefined, subtitle = undefined, left = undefined, right = undefined, ...rest } = $props();

  // The iOS bar centres its title by measuring its sides, but Framework7 measures only as a page mounts and as the
  // window resizes: a pane shown later (the phone stack's next screen), a new title or a side that gains a button
  // would leave it off centre. The bar measures again whenever it or a part of it changes size.
  const centred = navbar => {
    const observer = new ResizeObserver(() => f7ready(f7 => f7.navbar.size(navbar)));
    const watch = () => {
      observer.disconnect();
      for (const part of [navbar, ...navbar.querySelectorAll(':scope > .navbar-inner > *')]) observer.observe(part);
    };
    const parts = new MutationObserver(watch);
    parts.observe(navbar.querySelector('.navbar-inner'), { childList: true, subtree: true, characterData: true });
    watch();
    return () => { observer.disconnect(); parts.disconnect(); };
  };
</script>

{#snippet collapsed()}<span aria-hidden="true">{collection}</span>{/snippet}
{#if compact}
  <Navbar class="skills-navbar" {left} {right} {...rest} {@attach centred} large={!!collection}
    title={collection ? collapsed : heading} {@attach collection ? collectionTitle : undefined} titleLarge={collection ? heading : undefined} />
{:else}
  <Navbar class="skills-navbar skills-navbar-wide" {...rest}>
    <div class="skills-bar">
      {#if left}<div class="skills-bar-buttons">{@render left()}</div>{/if}
      <div class="skills-bar-heading">
        {@render heading()}
        {@render subtitle?.()}
      </div>
      {#if right}<div class="skills-bar-buttons">{@render right()}</div>{/if}
    </div>
  </Navbar>
{/if}
