import { openScreen, prototypeNow, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { notebooksApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));

export function setupNotebooks(page, screen) {
  return notebooksApi(prototypeNow(screen), screen.id);
}

export async function openNotebooks(page, id, intercept) {
  const screen = screens.find(s => s.id === id);
  if (!screen) throw new Error(`Unknown Notebooks screen: ${id}`);
  const api = setupNotebooks(page, screen);
  await openScreen(page, screen, { api: intercept ? intercept(api) : api });
  return api;
}
