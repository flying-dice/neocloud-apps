<script>
  /**
   * Messages' pinned conversations: large round pictures in a grid of three above the list, each with its name
   * beneath, and the blue dot when unread. `items`: [{ id, title, image, unread?, label?, onselect, testid }].
   */
  import { presentMenu } from '@neocloud/kit';
  import { buildMenu } from '@neocloud/kit/patterns/menus.js';

  /** `menu` on an item (menus.js) opens on a long press or a right click, as Messages' pinned conversations (Unpin). */
  let { items = [], ...rest } = $props();

  let timer;
  let pressed = false;
  const open = (item, element) => { if (item.menu) { pressed = true; presentMenu(buildMenu(item.menu), element); } };
  const hold = (item, event) => {
    pressed = false;
    const element = event.currentTarget;
    clearTimeout(timer);
    timer = setTimeout(() => open(item, element), 500);
  };
  const release = () => clearTimeout(timer);
</script>

<ul class="pinned" {...rest}>
  {#each items as item (item.id)}
    <li>
      <button type="button" aria-label={item.label ?? item.title} data-testid={item.testid}
        onclick={() => { if (!pressed) item.onselect?.(); pressed = false; }}
        onpointerdown={event => hold(item, event)} onpointerup={release} onpointerleave={release} onpointercancel={release}
        oncontextmenu={event => { event.preventDefault(); open(item, event.currentTarget); }}>
        <span class="picture">
          <img src={item.image} alt="" width="76" height="76" />
          {#if item.unread}<span class="dot" aria-label="Unread"></span>{/if}
        </span>
        <span class="title">{item.title}</span>
      </button>
    </li>
  {/each}
</ul>

<style>
  /* Messages' grid: 76 pt pictures, three across, the name in 11 pt secondary text. */
  /* As the prototype's grid: 8 pt above, 12 below, each item its 76 pt picture 6 pt over its title (118 pt a row). */
  .pinned { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px 12px; margin: 0; padding: 8px 16px 12px; list-style: none; }
  button { -webkit-touch-callout: none; user-select: none; }
  button { display: grid; justify-items: center; gap: 6px; width: 100%; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; color: inherit; }
  button:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 2px; border-radius: 12px; }
  .picture { position: relative; }
  img { display: block; border-radius: 50%; }
  .dot { position: absolute; left: -2px; top: 6px; width: 12px; height: 12px; border-radius: 50%; background: var(--nc-tint);
    box-shadow: 0 0 0 2px var(--nc-color-system-background); }
  .title { max-width: 100%; font: var(--nc-font-caption1); color: var(--nc-color-secondary-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
