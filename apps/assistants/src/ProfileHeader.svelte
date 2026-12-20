<script lang="ts">
  import { monogram } from '@neocloud/kit/patterns/icon-tile.js';
  import type { CardAction } from './types.ts';

  /**
   * An assistant's header, as Contacts heads a person (the shell has no record header, so Assistants lays one out with
   * the kit's type and colours). The picture or monogram, the name, and up to four quick actions. `backdrop`: the card,
   * on Contacts' grey gradient with the name large and white and the actions white on darker tiles. `link`: the edit
   * form's grey capsule under the picture (Add Photo). `size`: the picture's diameter.
   */
  interface Props { title?: string; image?: string; actions?: CardAction[]; link?: { title: string; onselect: () => void };
    size?: number; backdrop?: boolean }
  let { title, image, actions = [], link, size, backdrop = false }: Props = $props();
  const diameter = $derived(size ?? (backdrop ? 100 : 96));
</script>

<header class="profile" class:backdrop>
  <img class="avatar" src={image ?? monogram(title ?? '', diameter)} alt="" width={diameter} height={diameter} />
  {#if title}<h1>{title}</h1>{/if}
  {#if link}<button type="button" class="link" onclick={() => link.onselect()}>{link.title}</button>{/if}
  {#if actions.length}
    <div class="actions">
      {#each actions as action (action.title)}
        <button type="button" class="tile" aria-label={action.title} disabled={action.disabled || undefined} onclick={() => action.onselect()}>
          <nc-image-view image={action.symbol} tint-color="white" point-size="20" aria-hidden="true"></nc-image-view>
          <span>{action.title}</span>
        </button>
      {/each}
    </div>
  {/if}
</header>

<style>
  /* As SwiftUI sets a header in a grouped list: its own first section, 41 pt below the bar (measured, iOS 18 sheets). */
  .profile { display: grid; justify-items: center; gap: 6px; padding: 41px 16px 16px; text-align: center; }
  .avatar { border-radius: 50%; }
  h1 { margin: 0; font: var(--nc-font-large-title); }
  /* A bordered capsule button (SwiftUI's .bordered, .capsule): the tint on a grey fill. */
  .link { margin: 4px 0 0; padding: 7px 14px; border: 0; border-radius: 999px; background: var(--nc-color-tertiary-system-fill, rgba(118, 118, 128, 0.24));
    font: var(--nc-font-subheadline); color: var(--nc-tint); cursor: pointer; }
  .actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; width: 100%; margin-top: 4px; }

  /* Contacts' card: a grey gradient behind the picture, name and actions, starting below the solid bar; light grey in
     light mode, dark grey in dark mode, where the tiles lighten it rather than darken it. */
  .backdrop { gap: 14px; padding: 8px 16px 16px; background: linear-gradient(rgb(189, 189, 189), rgb(163, 163, 163)); }
  .backdrop h1 { font-size: 36px; font-weight: 400; line-height: 1.15; color: #fff; overflow-wrap: anywhere; }
  .tile { display: grid; justify-items: center; align-content: center; gap: 4px; min-height: 58px; padding: 0; border: 0; border-radius: 12px;
    background: rgba(0, 0, 0, 0.12); color: #fff; font: var(--nc-font-caption1); cursor: pointer; }
  .tile nc-image-view { height: 24px; display: grid; place-items: center; }
  .tile:disabled { opacity: 0.35; cursor: default; }
  .tile:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; }
  @media (prefers-color-scheme: dark) {
    .backdrop { background: linear-gradient(rgb(61, 61, 61), rgb(38, 38, 38)); }
    .tile { background: rgba(255, 255, 255, 0.1); }
  }
</style>
