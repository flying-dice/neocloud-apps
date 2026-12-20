<script lang="ts">
  import { tick } from 'svelte';
  import { app, quickAdd } from './store.svelte.ts';
  import { LIMITS, capped } from './model.ts';

  // A new issue's title, typed in place at the end of To Do, as Reminders adds a reminder: Return adds it and opens the
  // next; a blank title adds nothing and ends adding. Typing stops at 200 characters (decisions/003).
  /** `bare`: the field alone, for a board's card (not a list's row). */
  let { bare = false }: { bare?: boolean } = $props();
  type Field = HTMLElement & { text: string; focus(): void; updateComplete?: Promise<unknown> };
  let field: Field | undefined;

  /** Focused as it appears, so the keyboard comes up (STYLE-GUIDE rule 16). */
  function ready(element: HTMLElement) {
    field = element as Field;
    const limit = () => { if (field && [...(field.text ?? '')].length > LIMITS.issueTitle) field.text = capped(field.text, LIMITS.issueTitle); };
    const submit = async () => {
      const title = field?.text ?? '';
      if (!title.trim()) { app.adding = false; return; }
      if (await quickAdd(title) && field) { field.text = ''; await tick(); field.focus(); }
    };
    element.addEventListener('editingChanged', limit);
    element.addEventListener('primaryActionTriggered', submit);
    (field.updateComplete ?? Promise.resolve()).then(() => requestAnimationFrame(() => field?.focus()));
    return () => { element.removeEventListener('editingChanged', limit); element.removeEventListener('primaryActionTriggered', submit); };
  }
</script>

{#snippet input()}
  <nc-text-field class="field" border-style="none" placeholder="New Issue" return-key-type="next" autocapitalization-type="sentences"
    data-testid="new-issue" {@attach ready}></nc-text-field>
{/snippet}

{#if bare}{@render input()}{:else}<nc-row aria-label="New Issue" data-testid="quick-add">{@render input()}</nc-row>{/if}

<style>
  /* The kit's field is a flex box that centres its text: the row's 44 pt, text on its centre line. */
  .field { width: 100%; min-height: 44px; }
</style>
