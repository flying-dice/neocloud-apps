<script>
  import { onMount } from 'svelte';
  import App from '../src/App.svelte';
  import { app, chooseChat } from '../src/agents.svelte.js';
  import { install, scenarios } from './fixtures.js';

  /** One of `scenarios` in fixtures.js. */
  let { scenario = 'chat' } = $props();
  install(scenario);

  // The window loads its registry itself (App.svelte); open the scenario's chat once it has.
  onMount(() => {
    const open = scenarios[scenario].open;
    if (!open) return;
    const wait = setInterval(() => {
      if (!app.registry) return;
      clearInterval(wait);
      void chooseChat(open);
    }, 25);
    return () => clearInterval(wait);
  });
</script>

<App />
