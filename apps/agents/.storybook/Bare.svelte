<!-- The canvas for a story that is a whole app: the app brings its own Framework7 App, so no frame wraps it. -->
<main data-testid="story-canvas"><slot /></main>

<style>
  :global(#storybook-root) { height: 100%; }
  main { height: 100%; }
</style>
