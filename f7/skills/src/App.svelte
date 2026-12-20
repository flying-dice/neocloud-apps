<script>
  import { onMount, untrack } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import { f7ready } from 'framework7-svelte/shared/f7.js';
  import { app, showLibrary, start, toggleLibrary } from './skills.svelte.js';
  import Library from './Library.svelte';
  import SkillList from './SkillList.svelte';
  import Reader from './Reader.svelte';
  import Dialogs from './Dialogs.svelte';
  import Editor from './Editor.svelte';
  import SkillMenu from './SkillMenu.svelte';
  import { forgetMenu, menus } from './menu.svelte.js';

  onMount(start);

  // The passing confirmation (Saved, Copied, deleted) is Framework7's Toast. The words are also in the status region
  // below, so a screen reader hears them once.
  let toast = null;
  $effect(() => {
    const text = app.toast;
    untrack(() => {
      toast?.close();
      toast = null;
      if (!text) return;
      f7ready(f7 => {
        if (app.toast !== text) return;
        toast = f7.toast.create({
          text, position: 'bottom', closeTimeout: 2500, destroyOnClose: true, cssClass: 'skills-toast',
          on: {
            // destroyOnClose deletes the closed instance's params, so it must not be closed again.
            closed(instance) { if (toast === instance) toast = null; },
          },
        });
        toast.open();
      });
    });
  });
</script>

<!-- Framework7's iOS theme, following the device's appearance. The shared frame supplies both control tints.
     From 900 points the Library, list and reader sit side by side; from 700 the Library opens
     over the list; below 700 they are one stack (decision 005). -->
<!-- The collection bar attaches Framework7's scroll listener when it grows
     a large title on rotation, including after its initial pageInit. -->
<F7App navbar={{ collapseLargeTitleOnScroll: false }} theme="ios" darkMode="auto">
  <main id="workspace" class="skills-workspace" data-page={app.page} class:skills-library-shown={showLibrary()}
    data-testid="skills-workspace" inert={!!app.prompt || !!app.editor}>
    <!-- Behind a form, a question or the editor the window takes no focus or presses, as behind a native modal. -->
    <Library />
    <SkillList />
    <Reader />
    <!-- Over the list and reader while the Library is open beside them (700 to 899); Escape closes it too. -->
    <button class="skills-scrim" type="button" aria-label="Close Library" tabindex="-1" data-testid="skills-library-scrim"
      onclick={toggleLibrary}></button>
  </main>
  <!-- The first read's status, mounted for good outside the panes and their busy placeholders, so a screen reader hears it
       whichever pane is showing -->
  <p class="skills-visually-hidden" role="status" data-testid="skills-loading-status">{!app.loaded && !app.error ? 'Loading skills…' : ''}</p>
  <p class="skills-visually-hidden" role="status" data-testid="skills-toast">{app.toast}</p>
  {#each menus.list as menu (menu.key)}
    <SkillMenu {menu} onGone={() => forgetMenu(menu.key)} />
  {/each}
  <Dialogs />
  <Editor />
</F7App>
