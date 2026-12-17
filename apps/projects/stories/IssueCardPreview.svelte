<script>
  import List from 'framework7-svelte/components/list.svelte';
  import IssueCard from '../src/components/molecules/IssueCard.svelte';

  let { issue, dragging = false } = $props();
  let action = $state('');
</script>

<div class="lane">
  <List class="pj-cards" noChevron>
    <IssueCard {issue} {dragging} onopen={item => { action = 'Open ' + item.key; }}
      onmenu={item => { action = 'Menu ' + item.key; }}
      ondrag={(event, item) => { event.dataTransfer.setData('text/plain', item.key); action = 'Move ' + item.key; }} />
  </List>
  <output data-testid="issue-action">{action}</output>
</div>

<style>
  .lane { max-width: 280px; padding: 12px; background: var(--f7-page-bg-color); }
</style>
