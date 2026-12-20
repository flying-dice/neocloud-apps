<script>
  import { monogram } from '@neocloud/kit/patterns/icon-tile.js';

  /**
   * The middle of a conversation's bar, as iOS 18 Messages: the other party's round picture over their name; tapping
   * it opens their details. Use it as a Screen's `titleView`, with `barHeight={88}`.
   * `image`: a picture URL; without one the initials of `name` stand in.
   */
  let { name, image, onselect, label, ...rest } = $props();
</script>

<button type="button" class="header" aria-label={label ?? name} onclick={() => onselect?.()} {...rest}>
  <img src={image ?? monogram(name, 50)} alt="" width="50" height="50" />
  <span class="name">{name}</span>
</button>

<style>
  /* Messages' bar: a 50 pt avatar, 4 pt above its name in Caption type. */
  .header { display: grid; justify-items: center; gap: 4px; margin: 0; padding: 0; border: 0; background: none;
    color: var(--nc-color-label); cursor: pointer; }
  img { border-radius: 50%; }
  .name { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: var(--nc-font-caption1); }
  .header:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; border-radius: 8px; }
</style>
