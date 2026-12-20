// An issue's context menu (story 006): a long press, a secondary click, or a pointer's press and hold (as iPadOS opens one
// with a trackpad) shows its actions: move it to another status, or delete it.
import { NCContextMenuConfiguration, NCContextMenuInteraction, action, menu } from '@neocloud/kit';
import { STATUSES } from './model.ts';
import { app, issueById, move } from './store.svelte.ts';

const HOLD_MS = 500, SLOP = 10;
let held = false;
/** Whether a press and hold just opened a menu: the release that follows isn't a tap on the row (asked once). */
export const justHeld = () => { const was = held; held = false; return was; };

/** `{@attach issueMenu(id)}` on the issue's row or card. */
export const issueMenu = (id: number) => (view: HTMLElement & { addInteraction?: (interaction: unknown) => void }) => {
  const interaction = new NCContextMenuInteraction({
    configurationForMenuAtLocation: () => {
      const issue = issueById(id);
      if (!issue) return null;
      return new NCContextMenuConfiguration({ actionProvider: () => menu({ children: [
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
