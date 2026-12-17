<script>
  import { untrack } from 'svelte';
  import CalculatorPanel from '../src/components/organisms/CalculatorPanel.svelte';
  import { actions, caption, relativePercent } from '../src/calculator.js';

  let { initial, inlineTitle = false } = $props();
  let session = $state(untrack(() => structuredClone(initial)));
  let request = $state('');
  async function press(action, arg) {
    if (action === 'equals' || (action === 'percent' && relativePercent(session))) {
      request = action;
      return;
    }
    request = '';
    session = await actions[action]($state.snapshot(session), arg);
  }
</script>

<div class="calculator calc preview">
  <CalculatorPanel view={{ session, captionText: caption(session), glyph: 26, keyRadius: 32, resultSize: 32 }}
    {inlineTitle} onpress={press} />
  <output data-testid="preview-request">{request}</output>
</div>

<style>
  .preview { box-sizing: border-box; height: 100%; color: var(--calc-ink); }
</style>
