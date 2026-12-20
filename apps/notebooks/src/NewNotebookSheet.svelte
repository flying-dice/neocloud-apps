<script lang="ts">
  import { notebookProblem } from './rules.ts';
  import { addNotebook, app, closeSheet } from './store.svelte.ts';

  // New Notebook (stories/013): a name no other notebook has. While the name can't be used, one sentence says why and
  // Done stays off (Done, as iOS 18 Reminders' New List confirms).
  let name = $state('');
  const problem = $derived(name ? notebookProblem(name, app.notebooks.map(n => n.name)) : null);
  const ready = $derived(!problem && !!name.trim());

  function add() {
    if (!ready) return;
    closeSheet('new-notebook');
    void addNotebook(name);
  }
  const field = (element: HTMLElement & { text?: string }) => {
    const changed = (event: Event) => { name = (event as CustomEvent<{ text?: string }>).detail?.text ?? element.text ?? ''; };
    const enter = (event: KeyboardEvent) => { if (event.key === 'Enter') add(); };
    element.addEventListener('editingChanged', changed);
    element.addEventListener('keydown', enter);
    return () => { element.removeEventListener('editingChanged', changed); element.removeEventListener('keydown', enter); };
  };
</script>

<nc-stack>
  <nc-screen title="New Notebook" data-testid="new-notebook">
    <nc-bar-item system-item="cancel" placement="leading" data-testid="new-notebook-cancel" onclick={() => closeSheet('new-notebook')}></nc-bar-item>
    <nc-bar-item system-item="done" prominent disabled={!ready || undefined} data-testid="new-notebook-done" onclick={add}></nc-bar-item>
    <nc-list>
      <nc-section footer={problem ? undefined : 'A notebook keeps its notes, their links and tags apart from other notebooks.'}>
        <nc-row>
          <nc-text-field class="fill" border-style="none" placeholder="Name" accessibility-label="Name" return-key-type="done" autofocus {@attach field}></nc-text-field>
        </nc-row>
        <!-- The name's problem where the explanation was, in red, as iOS shows a field's problem. -->
        {#if problem}<div slot="footer" class="footer"><p class="problem" role="alert">{problem}</p></div>{/if}
      </nc-section>
    </nc-list>
  </nc-screen>
</nc-stack>

<style>
  .fill { width: 100%; min-height: 44px; }
  .footer { padding: 6px 20px 0; font: var(--nc-font-footnote); letter-spacing: var(--nc-tracking-footnote); }
  .problem { margin: 0; color: var(--nc-color-system-red); }
</style>
