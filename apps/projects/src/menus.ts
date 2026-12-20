// An issue's context menu (story 006): a long press, a secondary click, or a pointer's press and hold (as iPadOS opens one
// with a trackpad) shows its actions: move it to another status, or delete it.
import { NCContextMenuConfiguration, NCContextMenuInteraction, action, menu } from '@neocloud/kit';
import { STATUSES } from './model.ts';
import { app, issueById, move } from './store.svelte.ts';

const HOLD_MS = 500, SLOP = 10;
let held = false;
/** Whether a press and hold just opened a menu: the release that follows isn't a tap on the row (asked once). */
export const justHeld = () => { const was = held; held = false; return was; };

/**
 * A list row lifted over the blur on iPhone, as iOS 18 lifts it (prototype issue-menu): one card, rounded on every
 * corner, as wide as the window less 16 pt each side (a 362 pt row becomes 370 x 67.8 pt), the row's own content and
 * padding scaled with it, and no separator. The preview is the card, so the row itself isn't touched. On iPad the
 * kit's own lift in place is right; on iPhone it isn't yet (its 1.069 x 1.072 scale re-snaps the row's height, the
 * section's corner clip comes back, and the separator shows: a shared need), so the app gives the card itself.
 */
function liftedRow(row: HTMLElement): HTMLElement | null {
  const box = row.getBoundingClientRect();
  const content = row.querySelector(':scope > .two-lines') as HTMLElement | null;
  const chevron = row.shadowRoot?.querySelector('.accessory nc-image-view') as HTMLElement | null;
  if (!box.width || !content) return null;
  const windowWidth = (row as HTMLElement & { window?: HTMLElement | null }).window?.getBoundingClientRect().width ?? innerWidth;
  const scale = (windowWidth - 32) / box.width;
  const at = (element: Element) => { const r = element.getBoundingClientRect(); return `left:${r.left - box.left}px;top:${r.top - box.top}px;width:${r.width}px;height:${r.height}px`; };
  const card = document.createElement('div');
  // The row's own tertiary background, resolved where the row is: inside the presentation it would read as elevated.
  const background = getComputedStyle(row).getPropertyValue('--nc-color-tertiary-system-background').trim() || 'var(--nc-color-tertiary-system-background)';
  card.style.cssText = `width:100%;height:100%;overflow:hidden;background:${background}`;
  const inner = document.createElement('div');
  inner.style.cssText = `position:relative;width:${box.width}px;height:${box.height}px;transform:scale(${scale});transform-origin:0 0`;
  const text = content.cloneNode(true) as HTMLElement;
  text.style.cssText += `;position:absolute;${at(content)}`;
  inner.append(text);
  if (chevron) {
    const image = document.createElement('nc-image-view');
    // The kit's disclosure indicator: chevron.forward, 14 pt semibold, tertiary label.
    Object.assign(image, { image: 'chevron.forward' });
    image.setAttribute('point-size', '14');
    image.setAttribute('symbol-weight', 'semibold');
    image.setAttribute('tint-color', 'tertiaryLabel');
    image.setAttribute('aria-hidden', 'true');
    image.style.cssText = `position:absolute;${at(chevron)}`;
    inner.append(image);
  }
  card.append(inner);
  card.setAttribute('aria-label', row.getAttribute('aria-label') ?? '');
  return Object.assign(card, { preferredContentSize: { width: box.width * scale, height: box.height * scale } });
}

/** `{@attach issueMenu(id)}` on the issue's row or card. */
export const issueMenu = (id: number) => (view: HTMLElement & { addInteraction?: (interaction: unknown) => void }) => {
  const interaction = new NCContextMenuInteraction({
    configurationForMenuAtLocation: () => {
      const issue = issueById(id);
      if (!issue) return null;
      return new NCContextMenuConfiguration({ previewProvider: view.localName === 'nc-row' && app.compact ? () => liftedRow(view) : null,
        actionProvider: () => menu({ children: [
        menu({ options: ['displayInline'], children: STATUSES.filter(status => status.id !== issue.status).map(status =>
          action({ title: `Move to ${status.title}`, image: status.symbol, handler: () => move(id, status.id) })) }),
        action({ title: 'Delete', image: 'trash', attributes: ['destructive'], handler: () => (app.alert = { kind: 'delete-issue', id }) }),
      ] }) });
    },
  });
  if (view.addInteraction) view.addInteraction(interaction); else interaction.didMove(view);
  // The kit answers a touch's long press and a secondary click; a mouse or trackpad held down opens it too.
  let timer: ReturnType<typeof setTimeout> | undefined;
  let origin = { x: 0, y: 0 };
  const clear = () => { clearTimeout(timer); timer = undefined; };
  const down = (event: PointerEvent) => {
    held = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    origin = { x: event.clientX, y: event.clientY };
    timer = setTimeout(() => { timer = undefined; if (interaction.presentMenu(origin)) held = true; }, HOLD_MS);
  };
  const moved = (event: PointerEvent) => { if (timer && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > SLOP) clear(); };
  view.addEventListener('pointerdown', down);
  view.addEventListener('pointermove', moved);
  view.addEventListener('pointerup', clear);
  view.addEventListener('pointercancel', clear);
  return () => {
    clear();
    interaction.didMove(null);
    view.removeEventListener('pointerdown', down);
    view.removeEventListener('pointermove', moved);
    view.removeEventListener('pointerup', clear);
    view.removeEventListener('pointercancel', clear);
  };
};
