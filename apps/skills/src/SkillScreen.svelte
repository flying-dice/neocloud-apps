<script lang="ts">
  import { details, fileSummary, isMarkdown, orderedFiles } from './model.ts';
  import { app, openForm, showFile } from './store.svelte.ts';
  import ExpandButton from './ExpandButton.svelte';
  import TwoLines from './TwoLines.svelte';

  // The open skill, as iOS 18 Files shows a folder's Info and its contents together: what it's for, its details from
  // SKILL.md's front matter, then its files, SKILL.md first. Each file opens one step in, to be read.
  const skill = $derived(app.skill);
  const summary = $derived(app.skills.find(entry => entry.id === app.selected));
  const description = $derived(skill?.metadata?.description ?? '');
</script>

{#if app.selected === null}
  <nc-screen title="" data-screen="skill">
    <!-- iPad: Add Skill top right of the rightmost panel, with or without a skill open (rule 20, decision 007). -->
    {#if !app.compact}
      <nc-bar-item image="plus" aria-label="Add Skill" data-testid="add-skill" onclick={() => openForm({ kind: 'new-skill' })}></nc-bar-item>
    {/if}
    <nc-content-unavailable-view class="centered" image="book" text="No Skill Open"
      secondary-text={app.loaded && !app.skills.length ? 'Add a skill to get started.' : 'Choose a skill from the list.'}></nc-content-unavailable-view>
  </nc-screen>
{:else}
  <nc-screen title={skill?.name ?? summary?.name ?? ''} data-screen="skill" data-testid="skill">
    {#if !app.compact}
      <ExpandButton />
      <nc-bar-item image="plus" aria-label="Add Skill" data-testid="add-skill" onclick={() => openForm({ kind: 'new-skill' })}></nc-bar-item>
    {/if}
    {#if skill}
      <!-- ⋯ holds the rest (rule 4); Delete Skill last, in red, set apart. -->
      <nc-bar-item image="ellipsis.circle" aria-label="More" data-testid="more">
        <nc-action title="Rename Skill" symbol="pencil" onselect={() => openForm({ kind: 'rename-skill', skill: skill.id })}></nc-action>
        <nc-action title="Add File" symbol="doc.badge.plus" onselect={() => openForm({ kind: 'new-file', skill: skill.id })}></nc-action>
        <nc-action inline>
          <nc-action title="Delete Skill" symbol="trash" destructive
            onselect={() => (app.alert = { kind: 'delete-skill', skill: skill.id, name: skill.name })}></nc-action>
        </nc-action>
      </nc-bar-item>

      <nc-list>
        <nc-section header="Description">
          <nc-row aria-label={description || 'No description'}>
            <span class={['description', !description && 'none']}>{description || 'No description'}</span>
          </nc-row>
        </nc-section>
        <nc-section header="Details">
          {#each details(skill) as field (field.label)}
            <!-- Label and value; a long value wraps in full, as SwiftUI's LabeledContent. -->
            <nc-row aria-label={`${field.label}, ${field.value}`}>
              <span class="detail"><span class="label">{field.label}</span><span class="value">{field.value}</span></span>
            </nc-row>
          {/each}
        </nc-section>
        <nc-section header="Files" footer={skill.metadata?.is_front_matter === false
          ? 'SKILL.md has no front matter. Add a description between two --- lines at its top, so agents know when to use this skill.' : undefined}>
          {#each orderedFiles(skill) as file (file.id)}
            <nc-row accessory="chevron"
              aria-label={`${file.path}, ${fileSummary(file)}`} data-testid={'file-' + file.path} onselect={() => showFile(file.id)}>
              <TwoLines title={file.path} subtitle={fileSummary(file)} symbol={isMarkdown(file) ? 'doc.text' : 'doc.plaintext'} middle />
            </nc-row>
          {/each}
          <nc-row text="Add File" action data-testid="add-file" onselect={() => openForm({ kind: 'new-file', skill: skill.id })}></nc-row>
        </nc-section>
      </nc-list>
    {:else}
      <nc-content-unavailable-view class="centered" configuration="loading" text="Loading"></nc-content-unavailable-view>
    {/if}
  </nc-screen>
{/if}

<style>
  .description { display: block; padding: 12px 0; font: var(--nc-font-body); color: var(--nc-color-label); overflow-wrap: anywhere; }
  .description.none { color: var(--nc-color-secondary-label); }
  .detail { display: flex; align-items: first baseline; gap: 16px; width: 100%; padding: 11px 0; font: var(--nc-font-body); }
  .label { flex: none; color: var(--nc-color-label); }
  .value { flex: 1; min-width: 0; text-align: end; color: var(--nc-color-secondary-label); overflow-wrap: anywhere; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
