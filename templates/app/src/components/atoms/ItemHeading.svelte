<script>
  let { title, testId, element = $bindable() } = $props();
</script>

<h1 class="starter-heading" tabindex="-1" bind:this={element} data-testid={testId}>{title}</h1>
