<script lang="ts">
  /**
   * A section's footer as the kit draws one (the grouped footer's type and insets), in the warning red when it refuses
   * a value or says why a site isn't served (`warning`): #D70015 on the light ground and #FF6961 on the dark (4.8:1
   * and 7.4:1; the system red is 3.2:1 on light grey). Put it in an `nc-section`. The shell's `footer` is text only.
   */
  let { text, warning = false }: { text: string; warning?: boolean } = $props();
  /** The section's footer slot (Svelte allows `slot` only on an element written inside the custom element). */
  const footer = (element: HTMLElement) => { element.slot = 'footer'; };
</script>

<div class="footer" {@attach footer} role={warning ? 'alert' : undefined}>
  <nc-list-content-view configuration="groupedFooter" {text} text-color={warning ? 'light-dark(#d70015, #ff6961)' : undefined}></nc-list-content-view>
</div>

<style>
  /* An inset-grouped list's footer: its text in line with the rows' text. */
  .footer { padding-inline: calc(var(--nc-m-list-inset-grouped-inset) * 2); }
</style>
