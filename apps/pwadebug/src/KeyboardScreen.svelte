<script>
  import Screen from '@neocloud/uikit/patterns/Screen.svelte';
  import GroupedList from '@neocloud/uikit/patterns/GroupedList.svelte';
  import Composer from '@neocloud/uikit/patterns/Composer.svelte';
  import { app, log } from './store.svelte.js';

  // A conversation's layout, as Chats has it: the readout above, the kit's Composer at the foot. Tapping the field
  // opens the keyboard; the composer should sit on it, with the readout still visible above.
  let text = $state('');
  const sections = $derived([
    {
      id: 'keyboard', header: 'Keyboard',
      footer: 'Tap the field to open the keyboard. The composer should sit right on it. Sent text goes to the shared log.',
      rows: [
        { id: 'inner', title: 'Window (inner)', value: app.metrics.inner },
        { id: 'client', title: 'Document (client)', value: app.metrics.client },
        { id: 'viewport', title: 'Visual viewport', value: app.metrics.visualViewport, stacked: true, plain: true, mono: true },
        { id: 'kit', title: 'Kit window', value: app.metrics.kitWindow, stacked: true, plain: true, mono: true },
      ],
    },
  ]);
</script>

<Screen title="Keyboard" ground="grouped" fill data-screen="keyboard" data-testid="keyboard">
  <GroupedList appearance="insetGrouped" {sections} />
  <Composer value={text} placeholder="Type to open the keyboard" oninput={value => (text = value)}
    onsend={() => { log.write('keyboard sent: ' + text); text = ''; }}
    data-testid="composer" testids={{ field: 'composer-field', send: 'composer-send' }} />
</Screen>
