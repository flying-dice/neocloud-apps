<script>
  import Link from 'framework7-svelte/components/link.svelte';
  import Button from 'framework7-svelte/components/button.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListInput from 'framework7-svelte/components/list-input.svelte';
  import Sheet from './Sheet.svelte';
  import { describedField, nativeDisabled, submitOnEnter } from './attachments.js';
  import { canSave, dismiss, edited, recipes, remove, save } from './recipes.svelte.js';

  /** The image recipe editor (story 014): the image name and the Dockerfile, each refusal under its field, and Remove for
   *  a saved recipe. */
  const fieldNames = { name: 'Image name', dockerfile: 'Dockerfile' };

  function edit(field, value) {
    recipes[field] = value;
    edited();
  }
</script>

{#snippet cancel()}
  <Link role="button" disabled={recipes.busy} aria-disabled={String(recipes.busy)} data-testid="cancel-editor" onClick={dismiss}>Cancel</Link>
{/snippet}
{#snippet submit()}
  <Link role="button" disabled={!canSave()} aria-disabled={String(!canSave())} data-testid="save-recipe" aria-label="Save recipe"
    onClick={save}><strong>Save</strong></Link>
{/snippet}

<Sheet id="editor" title={recipes.editing ? 'Edit recipe' : 'New recipe'} testid="recipe-editor" focus="[data-testid=recipe-name] input"
  left={cancel} right={submit}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="ct-form" onkeydown={submitOnEnter(save)}>
    {#each ['name', 'dockerfile'] as field (field)}
      {@const message = recipes.errors[field]}
      <List inset strong dividers class={'ct-fields ct-fields--stacked' + (field === 'dockerfile' ? ' ct-dockerfile' : '')}>
        <ListInput label={fieldNames[field]} type={field === 'name' ? 'text' : 'textarea'} value={recipes[field]}
          placeholder={field === 'name' ? 'workspace/app:latest' : 'FROM alpine:3.20'} autocapitalize="off" autocorrect="off"
          autocomplete="off" spellcheck={false} disabled={recipes.busy} class={message ? 'ct-invalid' : undefined}
          data-testid={'recipe-' + field} onInput={event => edit(field, event.target.value)}
          {@attach describedField(fieldNames[field], message)} />
      </List>
      {#if message}<BlockFooter class="ct-error" role="alert" data-testid={'recipe-' + field + '-error'}>{message}</BlockFooter>{/if}
    {/each}
    {#if recipes.errors.form}<p class="ct-banner" role="alert" data-testid="recipe-error">{recipes.errors.form}</p>{/if}
    {#if recipes.editing}
      <div class="ct-sheet-actions">
        <Button type="button" large tonal round color="red" disabled={recipes.busy} data-testid="remove-recipe" onClick={remove}
          {@attach nativeDisabled(recipes.busy)}>Remove recipe</Button>
      </div>
    {/if}
  </div>
</Sheet>
