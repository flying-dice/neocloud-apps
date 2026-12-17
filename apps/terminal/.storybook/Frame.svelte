<script>
  import App from 'framework7-svelte/components/app.svelte';
</script>

<App theme="ios" darkMode="auto">
  <main class="tm-workspace" data-testid="story-canvas"><slot /></main>
</App>

<style>
  :global(#storybook-root) { height: 100%; }
  main.tm-workspace { height: 100%; overflow: auto; background: var(--f7-page-bg-color); padding: min(1.5vw, 12px); box-sizing: border-box; }
  /* The touch controls remain inspectable on a desktop Storybook canvas. */
  main.tm-workspace :global(.tm-keys:not([hidden])) { display: grid; }
</style>
