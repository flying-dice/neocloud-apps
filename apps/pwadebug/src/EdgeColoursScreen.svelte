<script>
  import { onDestroy } from 'svelte';
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import { COLOURS, setThemeColor, setPageBackground, showBands, replaceBands, removeBands, resetEdges } from '../shared/edges.js';
  import { app, log, remeasure } from './store.svelte.js';

  // Change one thing iOS may take its bars' colour from at a time, and watch which the bars follow. While the kit
  // follows the screen it rewrites theme-color and the page background on every change, so the switch hands the bars
  // over (ui-window's system-bars="manual"). Leaving the screen undoes everything and hands them back.
  let colour = $state(COLOURS[0].value);
  let kitFollows = $state(true);
  const win = () => document.querySelector('ui-window');

  function handOver(follow) {
    kitFollows = follow;
    if (follow) win()?.removeAttribute('system-bars'); else win()?.setAttribute('system-bars', 'manual');
    log.write(follow ? 'kit follows the screen' : 'kit hands the bars over');
  }

  function act(label, run) {
    if (kitFollows) handOver(false);
    run(colour);
    log.write(`${label} ${colour}`);
    remeasure();
  }

  onDestroy(() => {
    resetEdges();
    win()?.removeAttribute('system-bars');
    log.write('edge colours reset; kit follows the screen');
  });

  const sections = $derived([
    {
      id: 'kit', footer: 'On, the kit keeps theme-color, the page background and its own edge strips in step with the screen. Any change below turns it off.',
      rows: [{ id: 'follow', title: 'Kit Follows the Screen', accessory: 'switch', on: kitFollows, testid: 'kit-follows', onchange: (_, on) => handOver(on) }],
    },
    {
      id: 'colour', header: 'Colour',
      rows: COLOURS.map(c => ({
        id: 'colour-' + c.name, title: c.name, symbol: 'circle.fill', tile: c.value, accessory: colour === c.value ? 'checkmark' : 'none',
        testid: 'colour-' + c.name.toLowerCase(), onselect: () => (colour = c.value),
      })),
    },
    {
      id: 'set', header: 'Set',
      footer: 'Bands are fixed, full width and 12 px tall at both edges. Showing them again recolours them in place; replacing them adds new elements, which iOS may notice when it doesn’t notice a colour change.',
      rows: [
        { id: 'theme', title: 'Set theme-color', action: true, testid: 'set-theme', onselect: () => act('set theme-color', setThemeColor) },
        { id: 'page', title: 'Set Page Background', action: true, testid: 'set-page', onselect: () => act('set page background', setPageBackground) },
        { id: 'show', title: 'Show Bands', action: true, testid: 'show-bands', onselect: () => act('show bands', showBands) },
        { id: 'replace', title: 'Replace Bands', action: true, testid: 'replace-bands', onselect: () => act('replace bands', replaceBands) },
        { id: 'remove', title: 'Remove Bands', action: true, testid: 'remove-bands', onselect: () => act('remove bands', removeBands) },
        { id: 'reset', title: 'Reset Everything', destructive: true, testid: 'reset', onselect: () => { resetEdges(); handOver(true); remeasure(); } },
      ],
    },
    {
      id: 'now', header: 'Now',
      rows: [
        { id: 'now-theme', title: 'theme-color', value: app.metrics.themeColor },
        { id: 'now-page', title: 'Page background', value: app.metrics.pageBackground },
      ],
    },
  ]);
</script>

<Screen title="Edge Colours" ground="grouped" data-screen="edges" data-testid="edges">
  <GroupedList appearance="insetGrouped" {sections} />
</Screen>
