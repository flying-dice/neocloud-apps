<script lang="ts">
  // A text field that grows down as it wraps, as SwiftUI's TextField(axis: .vertical): the todo's title (Return leaves
  // it) and its notes (at least `lines` tall, up to `max`, then it scrolls). The kit's nc-text-field is one line and
  // nc-text-view has no placeholder, so this is the platform's textarea in the system's body type (README: shared need).
  let { value, placeholder, lines = 1, max = 12, secondary = false, singleParagraph = false, autofocus = false, testid, oninput, onfocus, onblur }: {
    value: string; placeholder: string; lines?: number; max?: number; secondary?: boolean; singleParagraph?: boolean; autofocus?: boolean; testid?: string;
    oninput: (text: string) => void; onfocus?: () => void; onblur?: () => void;
  } = $props();
  let area: HTMLTextAreaElement | undefined = $state();

  /** One line is the body's 22 pt; the box is as tall as its text, between `lines` and `max` lines. */
  function fit() {
    if (!area) return;
    area.style.height = '0px';
    const line = 22;
    area.style.height = Math.min(Math.max(area.scrollHeight, lines * line), max * line) + 'px';
  }
  $effect(() => { if (area && area.value !== value) area.value = value; fit(); });
  $effect(() => {
    if (!area) return;
    const observer = new ResizeObserver(fit);
    observer.observe(area);
    return () => observer.disconnect();
  });
</script>

<!-- svelte-ignore a11y_autofocus -->
<textarea bind:this={area} class:secondary rows={lines} {placeholder} aria-label={placeholder} data-testid={testid} {autofocus} spellcheck="true"
  oninput={() => { if (area) { if (singleParagraph && area.value.includes('\n')) area.value = area.value.replace(/\n+/g, ' '); oninput(area.value); fit(); } }}
  onkeydown={(event) => { if (singleParagraph && event.key === 'Enter') { event.preventDefault(); area?.blur(); } }}
  {onfocus} {onblur}></textarea>

<style>
  textarea { all: unset; display: block; box-sizing: border-box; width: 100%; resize: none; overflow-y: auto; white-space: pre-wrap; overflow-wrap: anywhere;
    font: var(--nc-font-body); letter-spacing: var(--nc-tracking-body); line-height: 22px; color: var(--nc-color-label); caret-color: var(--nc-tint); }
  textarea.secondary { color: var(--nc-color-secondary-label); }
  textarea::placeholder { color: var(--nc-color-tertiary-label); opacity: 1; }
</style>
