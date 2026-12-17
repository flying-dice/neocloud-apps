<script>
  import EmptyState from './EmptyState.svelte';
  import { untrack } from 'svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import BlockFooter from 'framework7-svelte/components/block-footer.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import SkillProperties from './components/organisms/SkillProperties.svelte';
  import Link from 'framework7-svelte/components/link.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import SkillTile from './components/atoms/SkillTile.svelte';
  import { isMarkdown, renderMarkdown } from './skill.js';
  import { app, back, chooseTag, edit, isRoot, openFile, readerLoading, readerTitle, selected } from './skills.svelte.js';
  import { pressable } from './elements.js';
  import Bar from './Bar.svelte';
  import ModeSwitch from './ModeSwitch.svelte';
  import { closeMenus, openMenu } from './menu.svelte.js';

  let skill = $derived(app.skill);
  let file = $derived(selected());
  let root = $derived(isRoot(file));
  let info = $derived(skill?.metadata);
  let markdown = $derived(isMarkdown(file));
  let preview = $derived(markdown && app.mode === 'Preview');
  let files = $derived(skill ? skill.files.filter(item => !isRoot(item)) : []);
  let lines = $derived(file && !preview ? file.text.split('\n') : []);
  // From 700 the reader's Back shows only on a file other than SKILL.md: the skill itself sits beside the list.
  let showBack = $derived(app.compact || (file && !root));

  // A breakpoint redraws the bar, and another skill or file changes what the Skill actions offer: an open menu closes.
  $effect(() => {
    app.compact;
    app.skill?.id;
    app.file;
    untrack(closeMenus);
  });

</script>

{#snippet heading()}
  <h2 id="detail-heading" class="skills-heading" tabindex="-1">{readerTitle()}</h2>
{/snippet}
{#snippet backButton()}
  <Link iconOnly aria-label={file && !root ? 'Back to ' + skill.name : 'Back'} data-testid="skills-reader-back" {@attach pressable} onClick={back}>
    <Icon aria-hidden="true" f7="chevron_left" />
  </Link>
{/snippet}
{#snippet actions()}
  {#if app.compact}
    <Link iconOnly aria-label="Edit" data-testid="skills-edit" {@attach pressable} onClick={edit}><Icon aria-hidden="true" f7="square_pencil" /></Link>
  {/if}
  <Link iconOnly aria-label="Skill actions" aria-haspopup="menu" data-testid="skills-actions" {@attach pressable} onClick={event => openMenu(event.currentTarget)}>
    <Icon aria-hidden="true" f7="ellipsis_circle" />
  </Link>
{/snippet}

<section id="reader-pane" class="skills-pane skills-reader" aria-label="Skill" data-testid="skills-reader" aria-busy={!!app.opening}
  inert={app.libraryOpen && !app.wide && !app.compact}>
  <View>
    <Page pageContent={false}>
      <Bar compact={app.compact} {heading} left={showBack ? backButton : undefined} right={file ? actions : undefined} />
      <p class="skills-visually-hidden" role="status" data-testid="skills-reader-loading">{readerLoading() ? 'Loading the skill…' : ''}</p>
      <PageContent id="skill-detail" class="skills-reader-content" data-loading={readerLoading() ? 'true' : undefined}>
        {#if readerLoading()}
          <!-- While a skill is on its way: its header, Properties and Files as Framework7's skeleton text in the real
               boxes -->
          <div class="skeleton-text skeleton-effect-wave" aria-hidden="true" data-testid="skills-reader-skeleton">
            <header class="skills-hero">
              <span class="skills-tile skills-tile-hero"></span>
              <div class="skills-hero-text"><p class="skills-hero-title">skill-name</p><p class="skills-mono">SKILL.md</p></div>
            </header>
            {#each ['Properties', 'Files'] as group (group)}
              <BlockTitle>{group}</BlockTitle>
              <List strong inset dividers><ListItem title="A line of the skill" /><ListItem title="Another line" /></List>
            {/each}
          </div>
        {:else if !file}
          <EmptyState glyph="doc_text" title="Select a Skill"
            message={app.error || 'Open a skill to read its instructions and files.'} />
        {:else}
          <header class="skills-hero">
            <SkillTile {skill} hero file={!root} />
            <div class="skills-hero-text">
              <h1 class="skills-hero-title" title={root ? skill.name : file.path}>{root ? skill.name : file.path}</h1>
              <p class="skills-mono skills-secondary">{root ? file.path : skill.name}</p>
            </div>
          </header>
          {#if app.error}<BlockFooter class="skills-error" role="alert">{app.error}</BlockFooter>{/if}
          {#if root}
            <SkillProperties name={skill.name} {info} {files} onTag={chooseTag} onFile={openFile} />
          {/if}
          {#if markdown}
            <ModeSwitch label="Reading mode" modes={['Preview', 'Source']} current={app.mode} onChoose={mode => { app.mode = mode; }} />
          {/if}
          <article class="skills-prose">
            {#if preview}
              {@html renderMarkdown(root ? info.markdown : file.text)}
            {:else}
              <div class="skills-source skills-mono">
                {#each lines as line, index (index)}
                  <div class="skills-source-line"><span class="skills-secondary" aria-hidden="true">{index + 1}</span><span>{line || ' '}</span></div>
                {/each}
              </div>
            {/if}
          </article>
        {/if}
      </PageContent>
    </Page>
  </View>
</section>
