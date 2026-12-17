<script>
  import IssueBoard from './components/organisms/IssueBoard.svelte';
  import { app, cardMenu, drop, issueForm } from './projects.svelte.js';

  let { issues } = $props();
  let target = $state(null);

  const dragStart = (event, issue) => {
    app.dragging = issue;
    event.dataTransfer.setData('text/plain', issue.key);
    event.dataTransfer.effectAllowed = 'move';
  };
  const dragOver = (event, status) => {
    target = app.dragging && app.dragging.status !== status ? status : null;
    if (target) event.preventDefault();
  };
  const dropped = (event, status) => {
    if (!app.dragging) return;
    event.preventDefault();
    target = null;
    drop(status);
  };
  const dragEnd = () => { app.dragging = null; target = null; };
</script>

<IssueBoard {issues} {target} draggingId={app.dragging?.id}
  onopen={issueForm} onmenu={cardMenu} ondrag={dragStart} onover={dragOver} ondrop={dropped}
  onend={dragEnd} onleave={() => { target = null; }} />
