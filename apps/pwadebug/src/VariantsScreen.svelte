<script>
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import { VARIANTS } from '../variants/list.js';
  import { log } from './store.svelte.js';

  // Each variant is a plain page with its own manifest (variants/plugin.js). Opened here it replaces PWA Debug in this
  // window; to install it, open it in Safari and add it to the Home Screen from there.
  const go = variant => {
    log.write('opening variant ' + variant.id);
    location.href = `./variants/${variant.id}.html`;
  };
  const row = v => ({ id: 'variant-' + v.id, title: v.title, subtitle: v.about, accessory: 'chevron', testid: 'variant-' + v.id, onselect: () => go(v) });
  const sections = [
    {
      id: 'install', header: 'Install Configuration',
      footer: 'Each is the reference configuration with one change. To compare them, open one in Safari (not in installed PWA Debug), then Share › Add to Home Screen. iOS keeps what a page had when it was added: after changing a variant, add it again.',
      rows: VARIANTS.filter(v => v.group === 'install').map(row),
    },
    {
      id: 'layout', header: 'Layout',
      footer: 'The reference configuration in different frames: the content scrolling inside a fixed frame (as the kit does), or the page itself scrolling under a glass bar, a solid app bar, or a glass bar with a tab bar. Each has a text field for the keyboard and rows to scroll.',
      rows: VARIANTS.filter(v => v.group === 'layout').map(row),
    },
  ];
</script>

<Screen title="Install Variants" ground="grouped" data-screen="variants" data-testid="variants">
  <GroupedList appearance="insetGrouped" {sections} />
</Screen>
