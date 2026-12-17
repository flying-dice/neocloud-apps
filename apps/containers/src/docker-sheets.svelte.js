import { app, containers, open, refresh, request } from './containers.svelte.js';
import { blankForm, blankRow, check, dockerAddress, request as createRequest } from './container-form.js';
import { normalize } from './container.js';
import { ask, closeSheet, openSheet, sheetOpen } from './transients.svelte.js';

/** The New Container form (stories 007, 011) and the Docker chooser (story 018). Both need provider operations. */
export const sheets = $state({
  form: blankForm(), banner: '', creating: false,
  address: '', connectError: '', connecting: false,
});

export const formCheck = () => check(sheets.form, containers().map(record => record.name));

export function openCreate(opener) {
  if (!openSheet('create', opener, dismissCreate)) return;
  sheets.form = blankForm();
  sheets.banner = '';
}

export const addRow = group => { sheets.form[group].push(blankRow[group]()); };
export const removeRow = (group, index) => { sheets.form[group].splice(index, 1); };

const dirty = () => JSON.stringify(sheets.form) !== JSON.stringify(blankForm());

/** Cancel: a changed form asks once before its values are lost (decision 004). */
export function dismissCreate() {
  if (sheets.creating) return;
  if (dirty()) {
    ask(document.querySelector('[data-testid="create-cancel"]'), 'Discard this container?', 'The values you typed will be lost.',
      'Keep editing', 'Discard', () => closeSheet('create'));
  } else {
    closeSheet('create');
  }
}

/** Create: Docker pulls a missing image and starts the container unless Start Now is off; a refusal is a banner and the values stay. */
export async function create() {
  if (sheets.creating || !formCheck().ready || !sheetOpen('create')) return;
  sheets.creating = true;
  sheets.banner = '';
  const body = createRequest(sheets.form);
  try {
    const { container } = await request('api/workspace/containers', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const record = normalize(container);
    // The new container's title takes focus, not the control that opened the sheet.
    closeSheet('create', 'inspector-title');
    // The new container is open in the inspector (story 007): listed at once, shown whatever the stack or search.
    app.rows = [...containers().filter(entry => entry.id !== record.id), record];
    app.stack = '';
    app.query = '';
    open(record.id);
    void refresh();
  } catch (error) {
    sheets.banner = `Couldn’t create “${body.name || body.image}”: ${error.message}`;
    document.querySelector('#create .page-content')?.scrollTo?.({ top: 0 });
  } finally {
    sheets.creating = false;
  }
}

/** The address in use: empty means the Docker on this node. */
const currentAddress = () => {
  const endpoint = app.health?.docker?.endpoint || '';
  return /^(tcp|ssh):\/\//.test(endpoint) ? endpoint : '';
};

export function openConnect(opener) {
  if (!openSheet('connect', opener, dismissConnect)) return;
  sheets.address = currentAddress();
  sheets.connectError = '';
}

export function dismissConnect() {
  if (!sheets.connecting) closeSheet('connect');
}

export const addressProblem = () => dockerAddress(sheets.address) ? '' : 'The address is not one Docker can be reached at.';

/** Connect: the provider keeps the chosen Docker between sessions; an empty address returns to this node. */
export async function connect() {
  if (sheets.connecting || addressProblem() || !sheetOpen('connect')) return;
  sheets.connecting = true;
  sheets.connectError = '';
  try {
    await request('api/workspace/docker/endpoint', {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: sheets.address.trim() }),
    });
    closeSheet('connect');
    await refresh();
  } catch (error) {
    sheets.connectError = error.message;
  } finally {
    sheets.connecting = false;
  }
}
