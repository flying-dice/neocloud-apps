<script>
  import { monogram } from './icon-tile.js';
  import { attrs } from './attrs.js';

  /**
   * The header of a record (a contact, an agent): a large round picture or monogram, a small caption, the name, and a
   * row of up to four quick actions (message, call, mail…) as tinted tiles. `actions`: [{ title, symbol, disabled?,
   * onselect }]. `link`: { title, onselect, capsule? } — a small tinted button under the name ("Change Name and
   * Photo"), or a grey capsule (Contacts' "Add Photo" when editing). `title` may be left out (an edit form).
   * `size`: the picture's diameter (96); `imageMargin`: space above and below it (a group's portrait, its members around it). `titleStyle`: 'title1' sets the name in bold Title 1 (Messages' group details). `backdrop`: Contacts' card, the header on a grey gradient that runs up under
   * the navigation bar, the name large and white, the actions white on darker tiles.
   */
  let { title, caption, image, actions = [], link, size, backdrop = false, titleStyle, imageMargin, ...rest } = $props();
  const diameter = $derived(size ?? (backdrop ? 100 : 96));
</script>

<header class="profile" class:backdrop {...rest}>
  <img class="avatar" src={image ?? monogram(title ?? '', diameter)} alt="" width={diameter} height={diameter} style:margin-block={imageMargin} />
  {#if caption}<p class="caption">{caption}</p>{/if}
  {#if title}<h1 class:title1={titleStyle === 'title1'}>{title}</h1>{/if}
  {#if link}<button type="button" class="link" class:capsule={link.capsule} onclick={() => link.onselect?.()}>{link.title}</button>{/if}
  {#if actions.length}
    <div class="actions">
      {#each actions as action (action.title)}
        {#if backdrop}
          <button type="button" class="tile" aria-label={action.title} disabled={action.disabled || undefined} onclick={() => action.onselect?.()}>
            <nc-image-view image={action.symbol} tint-color="white" point-size="20" aria-hidden="true"></nc-image-view>
            <span>{action.title}</span>
          </button>
        {:else}
          <nc-button {@attach attrs({ configuration: 'gray' })} image={action.symbol} title={action.title} aria-label={action.title} image-placement="top" button-size="medium"
            disabled={action.disabled || undefined} onprimaryActionTriggered={() => action.onselect?.()}></nc-button>
        {/if}
      {/each}
    </div>
  {/if}
</header>

<style>
  /* The kit has no record header, so this pattern lays one out with the kit's type and colours. */
  /* As SwiftUI sets a header in a grouped list: its own first section, 41 pt below the bar (measured, iOS 18 sheets). */
  .profile { display: grid; justify-items: center; gap: 6px; padding: 41px 16px 16px; text-align: center; }
  .avatar { border-radius: 50%; }
  .caption { margin: 6px 0 0; font: var(--nc-font-footnote); text-transform: uppercase; color: var(--nc-color-secondary-label); }
  h1 { margin: 0; font: var(--nc-font-large-title); }
  h1.title1 { font: var(--nc-font-title1); font-weight: 700; }
  .link { margin: 0; padding: 2px 6px; border: 0; background: none; font: var(--nc-font-subheadline); color: var(--nc-tint); cursor: pointer; }
  /* A bordered capsule button (SwiftUI's .bordered, .capsule): the tint on a grey fill. */
  .link.capsule { margin-top: 4px; padding: 7px 14px; border-radius: 999px; background: var(--nc-color-tertiary-system-fill, rgba(118, 118, 128, 0.24)); }
  .actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; width: 100%; margin-top: 10px; }
  .actions nc-button { width: 100%; }

  /* Contacts' card: a grey gradient behind the picture, name and actions, drawn up under the (transparent) bar; light
     grey in light mode, dark grey in dark mode, where the tiles lighten it rather than darken it. */
  .backdrop { gap: 14px; padding: calc(var(--nc-m-navigation-bar-top, 0px) + var(--nc-m-navigation-bar-height, 44px) + 8px) 16px 16px;
    margin-top: calc(-1 * (var(--nc-m-navigation-bar-top, 0px) + var(--nc-m-navigation-bar-height, 44px)));
    background: linear-gradient(rgb(189, 189, 189), rgb(163, 163, 163)); }
  .backdrop h1 { font: var(--nc-font-large-title); font-size: 36px; font-weight: 400; line-height: 1.15; color: #fff; overflow-wrap: anywhere; }
  .backdrop .caption { color: rgba(255, 255, 255, 0.8); }
  .backdrop .actions { margin-top: 4px; }
  .tile { display: grid; justify-items: center; align-content: center; gap: 4px; min-height: 58px; padding: 0; border: 0; border-radius: 12px;
    background: rgba(0, 0, 0, 0.12); color: #fff; font: var(--nc-font-caption1); cursor: pointer; }
  .tile nc-image-view { height: 24px; display: grid; place-items: center; }
  .tile:disabled { opacity: 0.35; cursor: default; }
  /* Dark mode, as the window takes it from the system (light-dark() would be rewritten by the build to depend on a
     color-scheme the stylesheet doesn't set). */
  @media (prefers-color-scheme: dark) {
    .backdrop { background: linear-gradient(rgb(61, 61, 61), rgb(38, 38, 38)); }
    .tile { background: rgba(255, 255, 255, 0.1); }
  }
  .tile:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; }
</style>
