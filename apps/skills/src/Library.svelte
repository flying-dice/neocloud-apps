<script>
  import { MediaQuery } from 'svelte/reactivity';
  import Link from 'framework7-svelte/components/link.svelte';
  import View from 'framework7-svelte/components/view.svelte';
  import Page from 'framework7-svelte/components/page.svelte';
  import PageContent from 'framework7-svelte/components/page-content.svelte';
  import BlockTitle from 'framework7-svelte/components/block-title.svelte';
  import List from 'framework7-svelte/components/list.svelte';
  import ListItem from 'framework7-svelte/components/list-item.svelte';
  import Icon from 'framework7-svelte/components/icon.svelte';
  import { tagCounts } from './skill.js';
  import { app, chooseTag, showLibrary, toggleLibrary } from './skills.svelte.js';
  import { pressable, rowLink } from './elements.js';
  import Bar from './Bar.svelte';

  // Only a partial-width drawer has a dismiss button. A full-width list is the root.
  const tall = new MediaQuery('(height >= 500px)');
  const drawer = $derived(!app.compact && !app.wide && tall.current);

  let tags = $derived(tagCounts(app.skills));
  // Hidden from 700 to 899 until opened over the list; always there from 900 and as the phone stack's first screen.
  let hidden = $derived(!app.compact && !app.wide && !showLibrary());
</script>

{#snippet row(label, glyph, tag, total)}
  {@const identity = tag ? 'tag-' + tag : 'all'}
  {@const current = !app.compact && app.tag === tag}
  <ListItem link noChevron={!app.compact} selected={current} onClick={() => chooseTag(tag)}
    {@attach rowLink({
      'aria-current': current ? 'true' : 'false',
      'aria-label': `${label}, ${total} skill${total === 1 ? '' : 's'}`,
      'data-testid': 'skills-library-row-' + identity,
    })}>
    {#snippet media()}<Icon aria-hidden="true" f7={glyph} class="skills-library-glyph" />{/snippet}
    {#snippet title()}<span class="skills-library-label" data-testid={'skills-library-label-' + identity}>{label}</span>{/snippet}
    {#snippet after()}<span class="skills-library-count">{total}</span>{/snippet}
  </ListItem>
{/snippet}

{#snippet closeLibrary()}
  <Link iconOnly aria-label="Close Library" data-testid="skills-library-close" {@attach pressable} onClick={toggleLibrary}>
    <Icon aria-hidden="true" f7="chevron_left" />
  </Link>
{/snippet}

{#snippet heading()}
  <h1 id="library-title" class="skills-heading" tabindex="-1" data-testid="skills-library-title">Library</h1>
{/snippet}

<!-- Framework7's View keeps only its own props: the pane around it carries the pane's name, test id and inertness. -->
<aside id="library-pane" class="skills-pane skills-library" aria-label="Library" data-testid="skills-library" inert={hidden}>
  <View>
    <Page pageContent={false} withNavbarLarge={app.compact}>
      <Bar compact={!app.wide} collection={app.compact ? "Library" : undefined} {heading}
        left={drawer ? closeLibrary : undefined} />
      <PageContent id="library" class="skills-library-content" role="navigation" aria-label="Library">
        {#if !app.loaded && !app.error}
          <!-- While the skills are on their way: All Skills and three tags as Framework7's skeleton text in the real
               rows' boxes (the status in App.svelte says what is loading) -->
          <div class="skeleton-text skeleton-effect-wave" aria-busy="true" data-testid="skills-library-loading">
            <div aria-hidden="true">
              <List menuList class="skills-library-list">
                <ListItem title="All Skills">{#snippet media()}<Icon f7="square_stack_3d_up" class="skills-library-glyph" />{/snippet}</ListItem>
              </List>
              <BlockTitle>Tags</BlockTitle>
              <List menuList class="skills-library-list">
                {#each ['quality', 'release', 'writing'] as placeholder (placeholder)}
                  <ListItem title={placeholder}>{#snippet media()}<Icon f7="tag" class="skills-library-glyph" />{/snippet}</ListItem>
                {/each}
              </List>
            </div>
          </div>
        {:else}
          <List menuList class="skills-library-list" aria-label="Skills">
            {@render row('All Skills', 'square_stack_3d_up', '', app.skills.length)}
          </List>
          {#if tags.length}
            <BlockTitle id="tags-title" role="heading" aria-level="2" class="skills-tags-title">Tags</BlockTitle>
            <List menuList class="skills-library-list" aria-labelledby="tags-title">
              {#each tags as [tag, total] (tag)}{@render row(tag, 'tag', tag, total)}{/each}
            </List>
          {/if}
        {/if}
      </PageContent>
    </Page>
  </View>
</aside>
