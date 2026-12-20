import { mount } from 'svelte';
import '@neocloud/shell';
import '@xterm/xterm/css/xterm.css';
import App from './App.svelte';
import { app, attachSession, endAll, newSession } from './terminal.svelte.ts';

mount(App, { target: document.body });

// Opening Terminal opens a shell straight away (story 001); a reload starts afresh (story 009). The UI spec
// (tests/spec/fixtures.js) instead hands the page the shells its sample window holds, as the prototype's launch
// arguments load its sample sessions.
const sample = (window as unknown as { terminalSample?: { sessions: { id: string; lastOutput: number }[]; open: number | null } }).terminalSample;
if (sample) {
  for (const { id, lastOutput } of sample.sessions) attachSession(id, lastOutput);
  app.selection = sample.open;
} else {
  newSession();
}

// The window's shells end with it (story 008).
addEventListener('pagehide', endAll);
