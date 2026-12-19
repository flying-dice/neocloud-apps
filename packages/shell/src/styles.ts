/**
 * The shell's page-level sheet: the light-DOM content its elements draw themselves (a message row's grid) and
 * <nc-content>'s text, in the kit's type and colours. Adopted once, by the first element that needs it.
 */
const CSS = `
/* Mail's row: a 40 pt picture, the sender in bold with the time on its line, the preview beneath. */
.nc-message { position: relative; display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; column-gap: 12px;
  align-items: baseline; width: 100%; padding: 10px 0; }
.nc-message .nc-avatar { grid-row: 1 / span 3; align-self: center; border-radius: 50%; }
.nc-message .nc-from { font: var(--ui-font-headline); color: var(--ui-color-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nc-message .nc-time { display: inline-flex; align-items: center; gap: 6px; font: var(--ui-font-subheadline); color: var(--ui-color-secondary-label); }
.nc-message .nc-time ui-image-view { width: 8px; height: 13px; }
.nc-message .nc-subject { grid-column: 2 / 4; font: var(--ui-font-subheadline); font-weight: 600; color: var(--ui-color-label);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nc-message .nc-preview { grid-column: 2 / 4; font: var(--ui-font-subheadline); color: var(--ui-color-secondary-label);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Mail's two-line preview: always two lines tall, so every row is the same height. */
.nc-message.two { padding: 12px 0; row-gap: 1px; }
.nc-message.two .nc-avatar { align-self: start; margin-top: 2px; }
.nc-message.two .nc-preview { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;
  line-clamp: 2; min-height: calc(2 * 1lh); }
.nc-message .nc-dot { position: absolute; left: -14px; top: 16px; width: 10px; height: 10px; border-radius: 50%; background: var(--ui-tint); }
.nc-message .nc-dot[hidden], .nc-message [hidden] { display: none; }

/* A page of text. */
/* Full width up to a readable 680 pt, centred beyond it: never shrunk to its text inside a grid or flex parent. */
nc-content { display: block; box-sizing: border-box; width: 100%; max-width: 680px; margin: 0 auto; padding: 16px 20px 32px;
  font: var(--ui-font-body); color: var(--ui-color-label); overflow-wrap: anywhere; }
nc-content h1 { font: var(--ui-font-title2); font-weight: 700; margin: 4px 0 6px; }
nc-content h2 { font: var(--ui-font-headline); margin: 20px 0 6px; }
nc-content p, nc-content ul, nc-content ol { margin: 0 0 12px; }
nc-content a { color: var(--ui-tint); }
nc-content hr { border: 0; border-top: 0.5px solid var(--ui-color-separator); margin: 14px 0; }
nc-content .nc-meta { font: var(--ui-font-subheadline); color: var(--ui-color-secondary-label); margin: 0 0 2px; }
nc-content .nc-meta.center { text-align: center; font: var(--ui-font-footnote); margin-bottom: 10px; }
/* An editable text, as a note's: the page's own type, no box, growing with what is typed. */
nc-content textarea { display: block; box-sizing: border-box; width: 100%; min-height: 60vh; margin: 0; padding: 0; border: 0;
  outline: none; resize: none; background: transparent; color: inherit; font: inherit; line-height: 1.35; field-sizing: content; }
nc-content textarea::placeholder { color: var(--ui-color-tertiary-label); }
`;

let adopted = false;
export function adoptGlobalStyles() {
  if (adopted || typeof document === 'undefined') return;
  adopted = true;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}
