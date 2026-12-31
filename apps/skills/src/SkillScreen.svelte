<script lang="ts">
  import { NCListContentConfiguration } from '@neocloud/kit';
  import { details, fileSummary, isMarkdown, orderedFiles } from './model.ts';
  import { app, openForm, showFile } from './store.svelte.ts';
  import ExpandButton from './ExpandButton.svelte';
  import type { SkillFile } from './types.ts';

  // The open skill, as iOS 18 Files shows a folder's Info and its contents together: what it's for, its details from
  // SKILL.md's front matter, then its files, SKILL.md first. Each file opens one step in, to be read.
  const skill = $derived(app.skill);
  const summary = $derived(app.skills.find(entry => entry.id === app.selected));
  const description = $derived(skill?.metadata?.description ?? '');

  /** A file's row, as the prototype's Label in a List: its symbol in a 28 pt column (text at 84 pt), the path on one
   *  line cut in the middle over one line of grey subheadline. The kit lays it out as UIKit's cell, so its separator
   *  starts at the text. */
  function fileRow(file: SkillFile) {
    const content = NCListContentConfiguration.cell();
    content.text = file.path;
    content.secondaryText = fileSummary(file);
    content.image = isMarkdown(file) ? 'doc.text' : 'doc.plaintext';
    content.textProperties.numberOfLines = 1;
    content.textProperties.lineBreakMode = 'byTruncatingMiddle';
    content.secondaryTextProperties.numberOfLines = 1;
    content.imageProperties.reservedLayoutWidth = 28;
    // The prototype's 61.33 pt row: the 20.33 pt title 1 pt over the subtitle; the kit's one-line title is 20 pt.
    content.textToSecondaryTextVerticalPadding = 4 / 3;
    return content;
  }

  /** LabeledContent's stacked value is as wide as its widest line, its lines aligned to that block's end. CSS sizes a
   *  wrapped line box to the row instead, so the value gives up the rest of the row as end padding. */
  function fitLines(value: HTMLElement) {
    const fit = () => {
      value.style.paddingInlineEnd = '';
      const range = document.createRange();
      range.selectNodeContents(value);
      const lines = [...range.getClientRects()];
      if (lines.length < 2) return;
      const widest = Math.ceil(Math.max(...lines.map(line => line.width)));
      value.style.paddingInlineEnd = `${Math.max(0, value.clientWidth - widest)}px`;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(value.parentElement!);
    return () => observer.disconnect();
  }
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
            <!-- Label and value side by side, as SwiftUI's LabeledContent; a value that doesn't fit beside its label goes
                 under it, wrapping across the row. -->
            <nc-row aria-label={`${field.label}, ${field.value}`}>
              <span class="detail"><span class="label">{field.label}</span><span class="value" {@attach fitLines}>{field.value}</span></span>
            </nc-row>
          {/each}
        </nc-section>
        <nc-section header="Files" footer={skill.metadata?.problem ?? (skill.metadata?.is_front_matter === false
          ? 'SKILL.md has no front matter. Add a description between two --- lines at its top, so agents know when to use this skill.' : undefined)}>
          {#each orderedFiles(skill) as file (file.id)}
            <nc-row accessory="chevron" contentConfiguration={fileRow(file)}
              aria-label={`${file.path}, ${fileSummary(file)}`} data-testid={'file-' + file.path} onselect={() => showFile(file.id)}></nc-row>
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
  /* Side by side while the value fits unbroken beside its label; otherwise it wraps to its own line under the label. */
  .detail { display: flex; flex-wrap: wrap; align-items: first baseline; justify-content: space-between; column-gap: 16px;
    width: 100%; padding: 11px 0; font: var(--nc-font-body); line-height: 22px; }
  .label { flex: none; color: var(--nc-color-label); }
  .value { flex: 0 1 auto; min-width: 0; box-sizing: border-box; text-align: end; color: var(--nc-color-secondary-label); overflow-wrap: anywhere; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px)); }
</style>
