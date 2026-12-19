import MarkdownIt from 'markdown-it';

// Markdown as an assistant writes it: no raw HTML, links opened in a new tab.
const md = new MarkdownIt({ html: false, linkify: true, breaks: false });
const link = md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx].attrSet('target', '_blank');
  tokens[idx].attrSet('rel', 'noopener noreferrer');
  return link(tokens, idx, options, env, self);
};

/** Markdown to HTML, safe to set as a component's inner HTML (raw HTML in the source is escaped). */
export const renderMarkdown = text => md.render(String(text ?? ''));

/** Markdown as plain text, for a one- or two-line preview: the words, without the marks. */
export function plainText(text) {
  // The blocks' words in order, as the prototype's MarkdownView.plain: a numbered item keeps its number ("1."), bullets
  // and heading marks go, a code block's lines run on.
  const out = [];
  for (const token of md.parse(String(text ?? ''), {})) {
    if (token.type === 'list_item_open' && /[.)]/.test(token.markup)) out.push(token.info + token.markup);
    else if (token.type === 'inline') out.push((token.children ?? []).map(child =>
      child.type === 'text' || child.type === 'code_inline' ? child.content : child.type.endsWith('break') ? ' ' : '').join(''));
    else if (token.type === 'fence' || token.type === 'code_block') out.push(token.content);
  }
  return out.join(' ').replace(/\s+/g, ' ').trim();
}
