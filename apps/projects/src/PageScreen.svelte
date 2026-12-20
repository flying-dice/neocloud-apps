<script lang="ts">
  import { app, canKeepDraft, cancelDraft, editPage, keepDraft, newPage, pageById, pushPage } from './store.svelte.ts';
  import { LIMITS, capped, children, updated } from './model.ts';
  import Markdown from './Markdown.svelte';
  import ItemBar from './ItemBar.svelte';

  // A page: read on the white ground (STYLE-GUIDE rule 10) with its whole title above its text, the pages under it at its
  // end; or, after Edit, its title and text in fields, with Cancel and Done in the bar (as Contacts edits a card). A new
  // page (`id` null) opens ready to write, its title first (rule 16).
  let { id, screen, pushed = false }: { id: number | null; screen: string; pushed?: boolean } = $props();
  const page = $derived(pageById(id));
  const draft = $derived(app.draft && app.draft.id === id ? app.draft : null);
  const under = $derived(page ? children(app.workspace, page.id) : []);

  /** A text area that grows with what it holds, as a SwiftUI TextField(axis: .vertical) does. */
  function grows(area: HTMLTextAreaElement) {
    const fit = () => { area.style.height = 'auto'; area.style.height = area.scrollHeight + 'px'; };
    $effect(() => { void draft?.title; void draft?.body; fit(); });
    const observer = new ResizeObserver(fit);
    observer.observe(area);
    return () => observer.disconnect();
  }
</script>

<nc-screen title="" ground="plain" data-screen={screen} data-testid="page" left-items-supplement-back-button={(pushed && !draft) || undefined}
  hides-back-button={!!draft || undefined}>
  {#if draft}
    <nc-bar-item system-item="cancel" placement="leading" data-testid="page-cancel" onclick={cancelDraft}></nc-bar-item>
    <nc-bar-item system-item="done" prominent data-testid="page-done" disabled={!canKeepDraft(draft) || undefined} onclick={keepDraft}></nc-bar-item>
    <div class="page">
      <!-- What the person must know while editing, where they edit (no banners, STYLE-GUIDE rule 18). -->
      {#if draft.deletedElsewhere || draft.changedElsewhere}
        <p class="notice"><nc-image-view image="exclamationmark.triangle" tint-color="secondaryLabel" point-size="15" aria-hidden="true"></nc-image-view><span
          >{draft.deletedElsewhere ? 'This page was deleted elsewhere, so it can’t be saved. Copy your text before you leave.'
            : 'An agent changed this page since you began. Done replaces its version with yours.'}</span></p>
      {/if}
      <textarea class="title" rows="1" placeholder="Title" aria-label="Title" data-testid="page-title" value={draft.title} autofocus={draft.id === null || undefined}
        {@attach grows} oninput={(event) => { draft.title = capped(event.currentTarget.value.replace(/\n/g, ''), LIMITS.pageTitle); event.currentTarget.value = draft.title; }}
        onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); (event.currentTarget.parentElement?.querySelector('.body') as HTMLElement | null)?.focus(); } }}></textarea>
      {#if !draft.title.trim() && (draft.title !== draft.originalTitle || draft.body !== draft.originalBody)}
        <p class="problem">A page needs a title.</p>
      {/if}
      <hr />
      <div class="body-space">
        <textarea class="body" rows="1" placeholder="Start writing" aria-label="Text" data-testid="page-body" value={draft.body} {@attach grows}
          oninput={(event) => { draft.body = capped(event.currentTarget.value, LIMITS.pageBody); event.currentTarget.value = draft.body; }}></textarea>
      </div>
      {#if draft.id !== null && !draft.deletedElsewhere}
        <!-- As Contacts ends a card being edited with Delete Contact (not once it is gone). -->
        <button type="button" class="row destructive" data-testid="delete-page" onclick={() => (app.alert = { kind: 'delete-page', id: draft.id! })}>Delete Page</button>
      {/if}
    </div>
  {:else if page}
    <!-- Edit, then add outermost (rule 20): the page's own action sits inside the project's add. -->
    <ItemBar />
    <nc-bar-item system-item="edit" data-testid="page-edit" onclick={() => editPage(page.id)}></nc-bar-item>
    <div class="page">
      <h1>{page.title}</h1>
      <p class="meta">{updated(page.updated)}</p>
      <div class="text"><Markdown text={page.body} /></div>
      <!-- The pages under this one, and adding one (story 012), as a plain list's section at the page's end; Add Page
           Under It is a tinted row, as Settings' Add Language. -->
      <h2>Pages Under It</h2>
      <div class="rows">
        {#each under as child (child.id)}
          <button type="button" class="row" data-testid={'child-' + child.id} onclick={() => pushPage(child.id)}>
            <span class="name">{child.title}</span>
            <nc-image-view image="chevron.forward" tint-color="tertiaryLabel" point-size="13" symbol-weight="semibold" aria-hidden="true"></nc-image-view>
          </button>
        {/each}
        <button type="button" class="row add" data-testid="add-under" onclick={() => newPage(page.id)}>Add Page Under It</button>
      </div>
    </div>
  {/if}
</nc-screen>

<style>
  .page { padding: 16px 20px; min-width: 0; }
  h1 { margin: -1px 0; font: var(--nc-font-title2); font-weight: 700; line-height: 28px; overflow-wrap: anywhere; }
  .meta { margin: 4px 0 0; font: var(--nc-font-footnote); line-height: 16px; color: var(--nc-color-secondary-label); }
  .text { margin-top: 16px; }
  h2 { margin: 31.5px 0 6px; font: var(--nc-font-headline); line-height: 20px; }
  /* A plain list's rows: hairlines between, 44 pt each. */
  .rows { border-top: var(--nc-hairline, 0.33px) solid var(--nc-color-separator); }
  .row { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; box-sizing: border-box; margin: 0; padding: 0; border: 0;
    border-bottom: var(--nc-hairline, 0.33px) solid var(--nc-color-separator); background: none; color: var(--nc-color-label); font: var(--nc-font-body);
    line-height: 22px; text-align: start; cursor: pointer; }
  .row:last-child { border-bottom: 0; }
  .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row nc-image-view { flex: none; }
  .add { color: var(--nc-tint); }
  .destructive { margin-top: 28px; border: 0; color: var(--nc-color-system-red); }
  .row:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: -2px; }
  .notice { display: flex; gap: 6px; align-items: flex-start; margin: 0 0 12px; font: var(--nc-font-subheadline); line-height: 19px; color: var(--nc-color-secondary-label); }
  .notice nc-image-view { flex: none; margin-top: 1px; }
  textarea { display: block; width: 100%; box-sizing: border-box; margin: 0; padding: 0; border: 0; outline: none; resize: none; overflow: hidden;
    background: transparent; color: var(--nc-color-label); }
  textarea::placeholder { color: var(--nc-color-placeholder-text, var(--nc-color-tertiary-label)); }
  .title { font: var(--nc-font-title2); font-weight: 700; line-height: 28px; }
  .problem { margin: 4px 0 0; font: var(--nc-font-footnote); color: var(--nc-color-secondary-label); }
  hr { margin: 12px 0; border: 0; border-top: var(--nc-hairline, 0.33px) solid var(--nc-color-separator); }
  .body-space { min-height: 200px; }
  .body { font: var(--nc-font-body); line-height: 22px; }
</style>
