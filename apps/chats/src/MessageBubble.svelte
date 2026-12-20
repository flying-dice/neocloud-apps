<script>
  /**
   * One message in a conversation, as iOS 18 Messages draws it: the person's own (`from="me"`) in a blue bubble on the
   * trailing side, everyone else's in a grey bubble on the leading side, each with its tail on the last of a run
   * (`tail`). `caption` is the small centred line above a run ("Today 16:18"); `status` the small trailing line
   * beneath ("Delivered"). The text keeps its line breaks.
   */
  let { from = 'them', tail = true, caption = undefined, status = undefined, children = undefined, ...rest } = $props();

  /** A wrapped bubble as wide as its longest line, as Messages (and SwiftUI's Text) draws it: CSS alone keeps a
   *  wrapped box at the full width it was offered. Measured again when the space it has changes. */
  function fit(bubble) {
    const measure = () => {
      bubble.style.width = '';
      const range = document.createRange();
      range.selectNodeContents(bubble);
      const lines = [...range.getClientRects()].filter(r => r.width > 0);
      if (new Set(lines.map(r => Math.round(r.top))).size < 2) return;
      const style = getComputedStyle(bubble);
      const widest = Math.max(...lines.map(r => r.right)) - Math.min(...lines.map(r => r.left));
      bubble.style.width = `${Math.ceil(widest + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)) + 1}px`;
    };
    measure();
    const observer = new ResizeObserver(() => requestAnimationFrame(measure));
    if (bubble.parentElement) observer.observe(bubble.parentElement);
    return () => observer.disconnect();
  }
</script>

{#if caption}<p class="caption">{caption}</p>{/if}
<div class={['bubble', from === 'me' ? 'me' : 'them', { tail }]} {@attach fit} {...rest}>{@render children?.()}</div>
{#if status}<p class="status">{status}</p>{/if}

<style>
  /* The kit has no message bubble; this is Messages' at iOS 18 sizes (17 pt text, 18 pt corners, 88 % width),
     coloured from the kit's system colours. */
  .bubble {
    position: relative; max-width: 88%; width: fit-content; box-sizing: border-box; padding: 7px 13px 8px;
    border-radius: 18px; font: var(--nc-font-body); line-height: 22px; white-space: pre-wrap; overflow-wrap: anywhere;
  }
  .them { align-self: flex-start; margin-left: 4px; background: var(--nc-color-system-gray5, #e9e9eb); color: var(--nc-color-label); }
  .me { align-self: flex-end; margin-right: 4px; background: var(--nc-color-system-blue); color: #fff; }
  /* The tail: a small curl at the bubble's bottom corner on the speaker's side */
  .tail::before, .tail::after { content: ''; position: absolute; bottom: 0; height: 20px; }
  .them.tail::before { left: -7px; width: 20px; background: inherit; border-bottom-right-radius: 16px 14px; }
  .them.tail::after { left: -10px; width: 10px; background: var(--nc-color-system-background, #fff); border-bottom-right-radius: 10px; }
  .me.tail::before { right: -7px; width: 20px; background: inherit; border-bottom-left-radius: 16px 14px; }
  .me.tail::after { right: -10px; width: 10px; background: var(--nc-color-system-background, #fff); border-bottom-left-radius: 10px; }
  .caption { align-self: center; margin: 8px 0 2px; font: var(--nc-font-caption1-emphasized); color: var(--nc-color-secondary-label); }
  .status { align-self: flex-end; margin: -2px 6px 0 0; font: var(--nc-font-caption1-emphasized); color: var(--nc-color-secondary-label); }
</style>
