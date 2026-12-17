<script>
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import Chip from 'framework7-svelte/components/chip.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import { pressable, rowLink } from '../../elements.js';
  import { otherFields } from '../../skill.js';

  let { name, info, files, onTag, onFile } = $props();
  const fields = $derived(info.is_front_matter ? otherFields(info) : []);
</script>

{#snippet property(label, value)}
  <ListItem class="skills-field">
    {#snippet inner()}
      <div class="property"><span>{label}</span><span>{value}</span></div>
    {/snippet}
  </ListItem>
{/snippet}

<section data-testid="skill-properties" aria-labelledby="properties-title">
  <BlockTitle id="properties-title" role="heading" aria-level="2">Properties</BlockTitle>
  <List strong inset dividers class="skills-card">
    {#if name.length > 24}
      {@render property('Name', name)}
    {/if}
    {#if !info.is_front_matter}
      <ListItem>
        {#snippet inner()}
          <p class="skills-secondary">There is no front matter. Put a description inside a YAML block at the top of SKILL.md.</p>
        {/snippet}
      </ListItem>
    {:else if info.description || info.version || info.tags.length}
      <ListItem class="skills-properties-row">
        {#snippet inner()}
          <div class="skills-properties">
          {#if info.description}<p class="skills-description">{info.description}</p>{/if}
          {#if info.version || info.tags.length}
            <div class="skills-chips">
              {#if info.version}<Chip text={'v' + info.version} class="skills-version" />{/if}
              {#each info.tags as tag (tag)}
                <Chip text={tag} class="skills-tag" title={tag} aria-label={'Show ' + tag} onclick={() => onTag(tag)}
                  {@attach pressable} />
              {/each}
            </div>
          {/if}
          </div>
        {/snippet}
      </ListItem>
    {/if}
    {#each fields as [key, value] (key)}
      {@render property(key, value)}
    {/each}
  </List>
</section>
<section data-testid="skill-files" aria-labelledby="files-title">
  <BlockTitle id="files-title" role="heading" aria-level="2">Files</BlockTitle>
  <List strong inset dividers class="skills-card skills-files">
    {#each files as item (item.id)}
      {@const slash = item.path.lastIndexOf('/') + 1}
      <ListItem link onClick={() => onFile(item.id)}
        {@attach rowLink({ 'data-testid': 'skill-file-' + item.id, 'aria-label': 'Open ' + item.path, title: item.path })}>
        {#snippet media()}<Icon aria-hidden="true" f7="doc_text" class="skills-file-glyph" />{/snippet}
        <!-- A file's path in monospaced 15, cut in the middle so its ending stays (decision 009) -->
        {#snippet title()}
          <span class="skills-path skills-mono"><span class="skills-path-head">{item.path.slice(0, slash)}</span><span
            class="skills-path-tail">{item.path.slice(slash)}</span></span>
        {/snippet}
      </ListItem>
    {:else}
      <ListItem title="No files" class="skills-secondary" />
    {/each}
  </List>
</section>

<style>
  .property {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    min-width: 0; width: 100%; font-size: 15px; overflow-wrap: anywhere; white-space: normal;
  }
  .property span:first-child { flex: none; max-width: 40%; }
  .property span:last-child { color: var(--skills-secondary); text-align: end; }
</style>
