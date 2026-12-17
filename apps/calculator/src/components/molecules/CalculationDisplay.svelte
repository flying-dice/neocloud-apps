<script>
  import { shown } from '../../calculator.js';

  let { session, captionText, resultSize } = $props();
</script>

<div class="display" data-testid="calculator-display">
  <p class="caption" role="status" aria-label={'Calculation ' + captionText}
    data-testid="calculator-caption">{captionText}</p>
  <p class="result" class:failed={session.phase === 'error'} role="status" aria-live="polite" aria-label="Result"
    data-testid="calculator-result" style:--result-size="{resultSize}px">{shown(session)}</p>
</div>
