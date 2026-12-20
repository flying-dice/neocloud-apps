<script lang="ts">
  import StateTile from './StateTile.svelte';
  import { stateLine } from './model.ts';
  import type { Service, Work } from './types.ts';

  /**
   * A service as an item (STYLE-GUIDE rule 11): its state's tile, its name, then in grey its state in words with the
   * manager's detail, and the start of its description (two lines at most); a chevron on a phone. Put it in an `nc-row`.
   * The shell's rows hold one line under the title; this is the prototype's three.
   */
  let { service, work, chevron = false }: { service: Service; work?: Work; chevron?: boolean } = $props();
</script>

<span class="service">
  <span class="lead"><StateTile state={service.state} busy={!!work} /></span>
  <span class="lines">
    <span class="first">
      <span class="name">{service.label}</span>
      {#if chevron}<nc-image-view class="chevron" image="chevron.forward" tint-color="tertiaryLabel" point-size="13" symbol-weight="semibold" aria-hidden="true"></nc-image-view>{/if}
    </span>
    <span class="line">{stateLine(service, work)}</span>
    {#if service.description}<span class="line description">{service.description}</span>{/if}
  </span>
</span>

<style>
  /* The 30 pt tile 2 pt below the name's top, the name 12 pt after it; 2 pt between the lines (the prototype's VStack). */
  .service { display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 13px 0; }
  .lead { flex: none; margin-top: 2px; }
  .lines { flex: 1; min-width: 0; display: grid; row-gap: 2px; }
  .first { display: flex; align-items: center; gap: 8px; }
  .name { flex: 1; min-width: 0; font: var(--nc-font-headline); color: var(--nc-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .chevron { flex: none; width: 8px; height: 13px; }
  .line { font: var(--nc-font-subheadline); color: var(--nc-color-secondary-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* Two lines at most, 20 pt apart with no leading above the first or below the last (TextKit's), and no word left
     alone on the last line, as iOS breaks them. */
  .description { white-space: normal; text-wrap: pretty; line-height: 20px; margin-block: -1px; display: -webkit-box; -webkit-box-orient: vertical;
    -webkit-line-clamp: 2; line-clamp: 2; }
</style>
