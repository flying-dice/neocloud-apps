import { openScreen, prototypeNow, prototypeScreens } from '@neocloud/tooling/prototype-spec';
import { notesApi } from './fixtures.js';

const screens = prototypeScreens(new URL('../../', import.meta.url));

export async function openNotes(page, start, intercept) {
  const screen = typeof start === 'string' ? screens.find(s => s.id === start) : start;
  // openScreen passes only the path. Keep the search terms with this page's fixture.
  const query = { text: '' };
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.pathname.endsWith('/api/search')) query.text = url.searchParams.get('q') ?? '';
  });
  const api = notesApi(prototypeNow(screen), screen.web?.api, query);
  await openScreen(page, screen, { api: intercept ? intercept(api) : api });
  return api;
}
