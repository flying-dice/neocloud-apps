<script lang="ts">
  import { KEYS } from './session.ts';
  import { app, pressKey } from './terminal.svelte.ts';

  /** Esc, Tab, Ctrl and the four arrows, evenly across a bar on top of the touch keyboard (decisions/003, story 011). */
  let { n }: { n: number } = $props();
</script>

<div class="keys" role="toolbar" aria-label="Keys">
  {#each KEYS as key (key.key)}
    <!-- A key keeps the focus in the shell, so the keyboard stays up. -->
    <button type="button" class="key" class:on={key.key === 'ctrl' && app.control} aria-label={key.name}
      aria-pressed={key.key === 'ctrl' ? (app.control ? 'true' : 'false') : undefined}
      onpointerdown={event => event.preventDefault()} onclick={() => pressKey(n, key.key)}>
      {#if 'symbol' in key}<nc-image-view image={key.symbol} tint-color="tintColor" aria-hidden="true"></nc-image-view>{:else}{key.title}{/if}
    </button>
  {/each}
</div>

<style>
  .keys { display: flex; justify-content: space-between; align-items: center; box-sizing: border-box; height: 44px; padding: 0 16px;
    background: light-dark(#f9f9f9, #1c1c1e); border-top: 0.5px solid var(--nc-color-separator); }
  .key { display: grid; place-items: center; min-width: 38px; height: 32px; padding: 0 6px; border: 0; border-radius: 6px; background: none;
    color: var(--nc-tint); font: var(--nc-font-body); font-family: ui-monospace, "SF Mono", Menlo, monospace; cursor: pointer; }
  .key.on { background: var(--nc-tint); color: #fff; }
  .key nc-image-view { width: 17px; height: 17px; }
  .key:focus-visible { outline: 2px solid var(--nc-tint); outline-offset: 1px; }
</style>
