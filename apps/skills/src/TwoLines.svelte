<script lang="ts">
  /**
   * A row's content as the prototype's rows draw it (rule 11): a title in body type over one line of grey subheadline,
   * each cut short to its line, after an SF Symbol in the tint as a Label's (`symbol`). `middle` cuts a path in the
   * middle instead, so its start and its file name both show.
   */
  let { title, subtitle, symbol, middle = false }: { title: string; subtitle: string; symbol?: string; middle?: boolean } = $props();
  const cut = $derived(middle ? title.lastIndexOf('/') + 1 : 0);
</script>

<span class={['two-lines', symbol && 'with-symbol']}>
  {#if symbol}<nc-image-view class="symbol" image={symbol} tint-color="tintColor" point-size="17" aria-hidden="true"></nc-image-view>{/if}
  <span class="lines">
  {#if middle && cut > 0}
    <span class="title split"><span class="head">{title.slice(0, cut)}</span><span class="tail">{title.slice(cut)}</span></span>
  {:else}
    <span class="title">{title}</span>
  {/if}
  <span class="subtitle">{subtitle}</span>
  </span>
</span>

<style>
  /* The prototype's row: 13 pt above and below, the title's 22 pt line over the subtitle's 18, 2 pt apart (66 pt). */
  .two-lines { display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; min-width: 0; width: 100%; padding: 12px 0; }
  .lines { display: grid; min-width: 0; }
  /* A Label in a List row (the prototype's file rows): the symbol centred in a 28 pt column, the text 16 pt after it;
     the rows are 61 pt, the title and subtitle 1 pt apart. */
  .with-symbol { grid-template-columns: 28px minmax(0, 1fr); column-gap: 16px; padding: 10px 0 9px; }
  .symbol { justify-self: center; }
  .title, .subtitle, .head, .tail { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .title { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); }
  .subtitle { font: var(--nc-font-subheadline); line-height: 20px; color: var(--nc-color-secondary-label); }
  .split { display: flex; min-width: 0; }
  .head { flex: 0 1 auto; min-width: 1.5em; }
  .tail { flex: 0 4 auto; min-width: 0; }
</style>
