<script>
  import Chip from 'framework7-svelte/components/chip.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { priorities, priorityLook, types, typeLook } from '../../project.js';

  let { kind, issue } = $props();
  const look = $derived(kind === 'priority' ? priorityLook[issue.priority] : typeLook[issue.type]);
  const text = $derived(kind === 'priority' ? priorities[issue.priority] : types[issue.type]);
</script>

<Chip class="pj-tag" data-tone={look.tone} {text} data-testid={'issue-' + kind + '-' + issue.key}>
  {#snippet media()}<Icon f7={look.symbol} size={12} aria-hidden="true" />{/snippet}
</Chip>
