<script lang="ts">
  import { counted, placeTitle, visibleSkills } from './model.ts';
  import { app, openForm, openSkill, retry, search } from './store.svelte.ts';
  import { attrs } from '@neocloud/kit/patterns/attrs.js';
  import TwoLines from './TwoLines.svelte';

  // The skills in the chosen place, by name: each its name over the start of its description (rule 11), the search
  // field on the page under the bar (rule 3), and the count at the foot, as Files counts a folder's items. Search and
  // Add Skill stay in every state, empty and didn't load included (decision 007).
  const skills = $derived(app.failed ? [] : visibleSkills(app.skills, app.place, search.text));
  const needle = $derived(search.text.trim());
</script>

{#snippet empty(attributes: Record<string, unknown>)}
  <!-- In the middle of the space below the search field, as SwiftUI lays ContentUnavailableView over a List. -->
  <nc-content-unavailable-view class="centered" {...attributes}></nc-content-unavailable-view>
{/snippet}

<nc-screen title={placeTitle(app.place)} data-screen="list" data-testid="skills-list">
  {#if app.compact}
    <!-- On iPad, Add Skill is top right of the rightmost panel instead (rule 20). -->
    <nc-bar-item image="plus" aria-label="Add Skill" data-testid="add-skill" onclick={() => openForm({ kind: 'new-skill' })}></nc-bar-item>
  {/if}
  <nc-search placeholder="Search" text={search.text} onsearch={(event: CustomEvent<{ text: string }>) => (search.text = event.detail.text)}></nc-search>

  {#if app.failed}
    <!-- Try Again is the prototype's .bordered button in ContentUnavailableView's actions: a small grey capsule
         (84 × 28 pt, subheadline; the kit's small size draws 86 × 28), 20 pt under the description. The view's
         button-title draws a medium rounded rectangle (96 × 34 pt, body), so the button is its slotted child. -->
    <nc-content-unavailable-view class="centered with-action" image="exclamationmark.triangle" text="Skills Didn’t Load"
      secondary-text="The node didn’t answer. Check your connection, then try again.">
      <nc-button class="action" {@attach attrs({ configuration: 'gray' })} button-size="small" corner-style="capsule"
        title="Try Again" data-testid="try-again" onprimaryActionTriggered={retry}></nc-button>
    </nc-content-unavailable-view>
  {:else if !app.loaded}
    {@render empty({ configuration: 'loading', text: 'Loading Skills' })}
  {:else if !skills.length}
    {#if needle}
      {@render empty({ image: 'magnifyingglass', text: `No Results for “${needle}”`, 'secondary-text': 'Check the spelling or try a new search.' })}
    {:else}
      {@render empty({ image: 'book', text: 'No Skills', 'secondary-text': 'A skill is instructions, and the files they refer to, that agents can be given. Tap + to add one.' })}
    {/if}
  {:else}
    <nc-list>
      <!-- The group sits 20 pt under the search field, as the prototype's (its contentMargins) and the house's first
           header (rule 3), not the 35 pt a group without a header is given under a bar. -->
      <nc-section style="--nc-m-list-grouped-section-spacing: 20px">
        {#each skills as skill (skill.id)}
          <nc-row aria-label={`${skill.name}, ${skill.description || 'No description'}`}
            current={(!app.compact && app.selected === skill.id) || undefined} data-testid={'skill-' + skill.id}
            onselect={() => openSkill(skill.id)}><TwoLines title={skill.name} subtitle={skill.description || 'No description'} /></nc-row>
        {/each}
        <div slot="footer" class="count">{counted(skills.length, 'skill')}</div>
      </nc-section>
    </nc-list>
  {/if}
</nc-screen>

<style>
  .count { padding: 7px 20px 12px; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); text-align: center; }
  .centered { box-sizing: border-box; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px); }
  .action { margin-top: 20px; }
  /* The prototype's Skills Didn’t Load starts 14 pt above No Skills, not the 24 pt that centring its 48.5 pt taller
     content would put it: SwiftUI sets a view with actions 10 pt lower than centred, so this one sits 10 pt lower. */
  .centered.with-action { margin-top: 20px; min-height: calc(var(--nc-window-height, 100dvh) - var(--_parent-content-top, 0px) - var(--_parent-content-bottom, 0px) - 52px - 5px - 20px); }
</style>
