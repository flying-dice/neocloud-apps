<script>
  import { onMount } from 'svelte';
  import App from '../src/App.svelte';
  import { agentById, app, chooseAgent, chooseChat, chooseType, editAgent, setDraft, showInfo } from '../src/agents.svelte.js';
  import { install, scenarios } from './fixtures.js';

  /** One of `scenarios` in fixtures.js. */
  let { scenario = 'chat' } = $props();
  install(scenario);

  // What each scenario does once the window has loaded its registry (itself: App.svelte), as the prototype's keys do.
  const actions = {
    chat: id => chooseChat(id),
    newchat: id => chooseAgent(id),
    info: id => showInfo(id, null),
    add: () => chooseType(null),
    typed: ({ agent, text, effort }) => { chooseAgent(agent); setDraft(text); app.effort = effort; },
    edit: id => editAgent(agentById(id), null),
    container: () => editAgent(null, null, 'container'),
    register: () => {
      editAgent(null, null);
      Object.assign(app.editor.fields, { name: 'Build Bot', endpoint: 'ws://build.example.com:5424/acp' });
    },
  };
  onMount(() => {
    const [action, argument] = scenarios[scenario].act ?? [];
    if (!action) return;
    const wait = setInterval(() => {
      if (!app.registry) return;
      clearInterval(wait);
      void actions[action](argument);
    }, 25);
    return () => clearInterval(wait);
  });
</script>

<App />
