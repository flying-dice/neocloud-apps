<script>
  import { renderMarkdown } from '@neocloud/kit/patterns/markdown.js';

  /**
   * Text written in Markdown (an assistant's reply, a note), in the kit's type: headings, paragraphs, lists, inline
   * code and code blocks, emphasis and links. Raw HTML in the text is shown as text, never run.
   */
  let { text = '', class: className = '', ...rest } = $props();
  // A long link may break after each slash, as iOS breaks a URL, so it fills the line it starts on.
  const breakable = (html) => html.replace(/(<a [^>]*>)([^<]*)(<\/a>)/g, (_, open, inner, close) => open + inner.replace(/\//g, '/<wbr>') + close);
</script>

<div class={['markdown', className]} {...rest}>{@html breakable(renderMarkdown(text))}</div>

<style>
  /* Body type on its 22 pt lines, as iOS sets it (the font variable alone leaves the line height to the browser). */
  .markdown { font: var(--nc-font-body); line-height: 22px; color: var(--nc-color-label); overflow-wrap: anywhere; }
  /* As SwiftUI lays the blocks out (the Chats prototype's MarkdownView): 8 pt apart, headings bold with 4 pt more
     above, a list's text 8 pt after its bullet or number. A SwiftUI Text's frame is its lines less 2 pt (its first
     line has no leading), so a run of text here gives back 2 pt of the gap after it. */
  .markdown :global(:is(p, ul, ol, pre, h1, h2, h3, h4)) { margin: 0 0 6px; }
  .markdown :global(pre) { margin-bottom: 8px; }
  .markdown > :global(:last-child) { margin-bottom: -2px; }
  .markdown :global(:is(h1, h2, h3, h4)) { margin-top: 8px; }
  .markdown > :global(:is(h1, h2, h3, h4):first-child) { margin-top: 4px; }
  .markdown :global(h1) { font: var(--nc-font-title2); font-weight: 700; line-height: 28px; }
  .markdown :global(h2) { font: var(--nc-font-title3); font-weight: 700; line-height: 26px; }
  .markdown :global(:is(h3, h4)) { font: var(--nc-font-headline); line-height: 22px; }
  .markdown :global(ul) { padding-left: 16px; }
  .markdown :global(ol) { padding-left: 23px; font-variant-numeric: tabular-nums; }
  .markdown :global(li::marker) { font: var(--nc-font-body); }
  .markdown :global(li + li) { margin-top: 6px; }
  /* Inline code as SwiftUI's Markdown sets it: the same size, monospaced, nothing behind it. */
  .markdown :global(code) { font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 1em; }
  .markdown :global(pre) { box-sizing: border-box; padding: 12px; border-radius: 10px; overflow-x: auto; background: var(--nc-color-secondary-system-background, #f2f2f7); }
  .markdown :global(pre) { font-size: 13px; line-height: 17px; }
  .markdown :global(pre code) { padding: 0; background: none; font-size: 13px; line-height: 17px; }
  .markdown :global(a) { color: var(--nc-tint, var(--nc-color-system-blue)); }
  /* Links as SwiftUI's Markdown draws them: in the tint, not underlined. */
  .markdown :global(a) { text-decoration: none; }
</style>
