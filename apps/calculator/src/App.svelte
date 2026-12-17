<script>
  import { MediaQuery } from 'svelte/reactivity';
  import Navbar from 'framework7-svelte/components/navbar.svelte';
  import { onMount } from 'svelte';
  import F7App from 'framework7-svelte/components/app.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import CalculatorPanel from './components/organisms/CalculatorPanel.svelte';
  import { press, start, view } from './calculator.svelte.js';

  // Match the .calc breakpoint in style.css. Tall phones use the large navbar instead of the inline title.
  const useLargeNavbar = new MediaQuery('(width < 700px) and (height > 480px)');
  onMount(start);
</script>

<!-- Framework7's iOS theme. -->
<F7App theme="ios" darkMode="auto" class="calculator">
  <Page withNavbarLarge={useLargeNavbar.current} noNavbar={!useLargeNavbar.current} noToolbar pageContent={false}>
    {#if useLargeNavbar.current}
      <Navbar large outline={false}>
        {#snippet titleLarge()}<h1 class="calc-heading">Calculator</h1>{/snippet}
      </Navbar>
    {/if}
    <PageContent class="calc" data-testid="calculator">
      <CalculatorPanel {view} inlineTitle={!useLargeNavbar.current} onpress={press} />
    </PageContent>
  </Page>
</F7App>
