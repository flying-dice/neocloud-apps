<script>
  import App from 'framework7-svelte/components/app.svelte';
</script>

<App theme="ios" darkMode="auto">
  <main data-testid="story-canvas"><slot /></main>
</App>

<style>
  :global(#storybook-root) { height: 100%; }
  main { container-type: inline-size; height: 100%; overflow: auto; }
</style>
