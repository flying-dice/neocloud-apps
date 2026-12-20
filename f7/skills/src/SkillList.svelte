<script>
  import CollectionToolbar from './CollectionToolbar.svelte';
  import EmptyState from './EmptyState.svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import { restoreSearch } from './restoreSearch.js';
  import CollectionSearch from './CollectionSearch.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import SkillRow from './components/molecules/SkillRow.svelte';
  import { count, matches } from './skill.js';
  import { addSkill, app, listTitle, openSkill, refresh, showLibrary, toggleLibrary, toggleSearch } from './skills.svelte.js';
  import { pressable } from './elements.js';
  import Bar from './Bar.svelte';

  let rows = $derived(app.skills.filter(skill => matches(skill, app.tag, app.query)));
  let query = $derived(app.query.trim());
  let summary = $derived(app.loaded ? count(rows.length, 'skill') : '');

  // Framework7's Searchbar names its field by the placeholder: name it for what it does, give it the id the search
  // button controls, and keep it in step with a search the app clears (choosing a tag).
  const searchField = root => {
    const input = root.querySelector('input');
    input.id = 'search';
    input.setAttribute('aria-label', 'Find a skill');
    input.tabIndex = 0;
    $effect(() => { if (input.value !== app.query) input.value = app.query; });
  };
</script>

{#snippet heading()}
  <h1 id="list-title" class="skills-heading" tabindex="-1">{listTitle()}</h1>
{/snippet}
{#snippet subtitle()}
  <p class="skills-count" aria-live="polite">{summary}</p>
{/snippet}
{#snippet libraryButton()}
  <Link iconOnly id="library-toggle" aria-label="Library" aria-controls="library-pane" aria-expanded={showLibrary() ? 'true' : 'false'}
    data-testid="skills-library-toggle" {@attach pressable} onClick={toggleLibrary}>
    <Icon aria-hidden="true" f7={app.compact ? 'chevron_left' : 'sidebar_left'} />
  </Link>
{/snippet}
{#snippet actions()}
  {#if !app.compact}
    <Link iconOnly id="search-toggle" aria-label="Find a skill" aria-controls="search" aria-expanded={app.searchOpen ? 'true' : 'false'}
      data-testid="skills-search-toggle" {@attach pressable} onClick={toggleSearch}><Icon aria-hidden="true" f7="search" /></Link>
  {/if}
  <Link iconOnly id="add-skill" aria-label="Add Skill" data-testid="skills-add" {@attach pressable} onClick={addSkill}>
    <Icon aria-hidden="true" f7="plus" />
  </Link>
{/snippet}

{#snippet searchBar()}
  <CollectionSearch {@attach restoreSearch} f7Slot="default"
    placeholder={app.compact ? 'Search skills' : 'Find a skill'} autocapitalize="none" autocorrect="off" spellcheck="false" value={app.query}
    class={app.compact ? '' : 'skills-search'} data-testid="skills-search" {@attach searchField}
    onSearchbarSearch={(_, text) => {
      app.query = text;
      // Keep an active phone filter visible if rotation reveals the wider toolbar.
      if (app.compact && text) app.searchOpen = true;
    }}
    onSearchbarClear={() => { app.query = ''; }} />
{/snippet}

<section id="list-pane" class="skills-pane skills-list" aria-label="Skills" data-testid="skills-list-pane"
  inert={app.libraryOpen && !app.wide && !app.compact}>
  <View>
    <Page pageContent={false} withNavbarLarge={app.compact}>
      <Bar compact={app.compact} collection={listTitle()} {heading} subtitle={app.compact ? undefined : subtitle}
        left={app.compact || !app.wide ? libraryButton : undefined} right={app.compact ? undefined : actions} />
      {#if app.compact}
        <CollectionToolbar search={searchBar}>{@render actions()}</CollectionToolbar>
      {/if}
      <PageContent id="skill-list" class="skills-list-content">
        {#if app.compact}
          <p class="nc-count" aria-live="polite">{summary}</p>
        {/if}
        {#if !app.compact && app.searchOpen}{@render searchBar()}{/if}
        {#if !app.loaded}
          {#if app.error}
            <EmptyState glyph="exclamationmark_triangle" title="Skills Didn’t Load" role="alert" data-testid="skills-load-failed"
              message={app.error}
              actionLabel="Try Again" actionTestId="skills-retry" onAction={() => refresh()} />
          {:else}
            <!-- While the skills are on their way: three rows as Framework7's skeleton text in the real rows' boxes
                 (tile, name, two-line description, tags and version) -->
            <div class="skeleton-text skeleton-effect-wave" aria-busy="true" data-testid="skills-list-loading">
              <List mediaList inset strong={app.compact} dividers={app.compact} class="skills-rows nc-records" aria-hidden="true">
                {#each [0, 1, 2] as index (index)}
                  <ListItem title="skill-name" after="v1.0.0" subtitle="tag · tag · 1 file" text="A description of what the skill is for, over two lines.">
                    {#snippet media()}<span class="skills-tile skills-tile-row"></span>{/snippet}
                  </ListItem>
                {/each}
              </List>
            </div>
          {/if}
        {:else if !rows.length && query}
          <EmptyState glyph="search" title="No Matching Skills"
            message={'No skills match “' + query + '”.'} />
        {:else if !rows.length}
          <EmptyState glyph="doc_text" title="No Skills"
            message="Skills are text bundles agents can read and use." />
        {:else}
          {#if app.error && !app.skill}<BlockFooter class="skills-error" role="alert">{app.error}</BlockFooter>{/if}
          <List mediaList inset strong={app.compact} dividers={app.compact} class="skills-rows nc-records" aria-label={listTitle()}>
            {#each rows as skill (skill.id)}
              <SkillRow {skill} current={app.skill?.id === skill.id} compact={app.compact} onopen={openSkill} />
            {/each}
          </List>
        {/if}
      </PageContent>
    </Page>
  </View>
</section>
