// Moving an issue by dragging it (story 006): an issue's row or card is dragged onto another status (a board's column,
// a list's section), which is outlined while it can take it. Dropped on its own status, nothing changes.
import { move } from './store.svelte.ts';
import type { Status } from './types.ts';

const TYPE = 'application/x-neocloud-issue';

/** `{@attach draggable(id)}` on an issue's row or card. */
export const draggable = (id: number) => (element: HTMLElement) => {
  element.draggable = true;
  const start = (event: DragEvent) => {
    event.dataTransfer?.setData(TYPE, String(id));
    event.dataTransfer?.setData('text/plain', String(id));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  };
  element.addEventListener('dragstart', start);
  return () => { element.removeEventListener('dragstart', start); element.draggable = false; };
};

/** `{@attach dropsTo(status)}` on a status's column or section: it takes a dragged issue, outlined while one is over it. */
export const dropsTo = (status: Status) => (element: HTMLElement) => {
  let depth = 0;
  const carries = (event: DragEvent) => !!event.dataTransfer?.types.includes(TYPE);
  const enter = (event: DragEvent) => { if (!carries(event)) return; event.preventDefault(); depth++; element.toggleAttribute('data-drop-target', true); };
  const over = (event: DragEvent) => { if (!carries(event)) return; event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'; };
  const leave = () => { depth = Math.max(0, depth - 1); if (!depth) element.removeAttribute('data-drop-target'); };
  const drop = (event: DragEvent) => {
    if (!carries(event)) return;
    event.preventDefault();
    depth = 0;
    element.removeAttribute('data-drop-target');
    const id = Number(event.dataTransfer?.getData(TYPE));
    if (id) move(id, status);
  };
  element.addEventListener('dragenter', enter);
  element.addEventListener('dragover', over);
  element.addEventListener('dragleave', leave);
  element.addEventListener('drop', drop);
  return () => {
    element.removeEventListener('dragenter', enter);
    element.removeEventListener('dragover', over);
    element.removeEventListener('dragleave', leave);
    element.removeEventListener('drop', drop);
  };
};
