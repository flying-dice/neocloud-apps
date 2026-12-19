<script>
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import { app, open } from './store.svelte.js';

  const tool = (id, title, symbol, tile, subtitle) => ({
    id: 'tool-' + id, title, subtitle, symbol, tile, accessory: 'chevron', testid: 'tool-' + id, onselect: () => open(id),
  });
  const fact = (title, value) => ({ title, value, accessory: 'chevron', onselect: () => open('diagnostics') });

  const sections = $derived.by(() => {
    const m = app.metrics;
    const s = m.safeArea;
    return [
      {
        id: 'install', header: 'This Install',
        footer: 'PWA Debug is installed exactly as every app ships: the shared tooling’s manifest and tags, and the kit’s window.',
        rows: [
          fact('Running', m.displayMode === 'standalone' ? 'Installed' : 'In a browser tab'),
          fact('Window', m.inner),
          fact('Screen', m.screen),
          fact('Safe Area', `${s.top} · ${s.bottom}`),
        ],
      },
      {
        id: 'tools', header: 'Tools',
        rows: [
          tool('diagnostics', 'Diagnostics', 'iphone', 'systemBlue', 'Every value the browser reports, live'),
          tool('edges', 'Edge Colours', 'paintbrush', 'systemOrange', 'What iOS colours its bars from'),
          tool('keyboard', 'Keyboard', 'keyboard', 'systemGreen', 'The window above the on-screen keyboard'),
          tool('variants', 'Install Variants', 'square.grid.2x2', 'systemPurple', 'One change at a time, each installable'),
          tool('log', 'Log', 'list.bullet', 'systemGray', 'What every page wrote to the node'),
          tool('configuration', 'Configuration', 'doc.text', 'systemTeal', 'The manifest and the install tags'),
        ],
      },
    ];
  });
</script>

<Screen title="PWA Debug" ground="grouped" data-screen="home" data-testid="home">
  <GroupedList appearance="insetGrouped" {sections} />
</Screen>
