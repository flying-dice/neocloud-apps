import { measure, summary, watch } from '../shared/measure.js';
import { createLog } from '../shared/log.js';

// The app's state: which tool is open (one stack: Home › a tool), the live snapshot, and the shared log, which every
// change writes to.
export const LOG_ENDPOINT = 'api/log';
export const log = createLog({ page: 'app', endpoint: LOG_ENDPOINT });

export const app = $state({
  stack: [],
  metrics: measure(),
  entries: [...log.entries],
});

log.subscribe(entries => { app.entries = [...entries]; });

let pending = 0;
watch(reason => {
  app.metrics = measure();
  // A burst of changes (the keyboard, a rotation) makes one entry, with the state it settled in.
  clearTimeout(pending);
  pending = setTimeout(() => log.write(reason + ': ' + summary()), 300);
});

/** Looks again: after a change the watch doesn't see (a colour set, the kit's window resized). */
export function remeasure() {
  requestAnimationFrame(() => requestAnimationFrame(() => { app.metrics = measure(); }));
}

export function open(tool) {
  app.stack = [tool];
  log.write('opened ' + tool);
}

/** The person went back (the back button or an edge swipe) to `screen`. */
export function shown(screen) {
  const id = screen?.dataset.screen;
  const index = app.stack.indexOf(id);
  app.stack = index < 0 ? [] : app.stack.slice(0, index + 1);
}

addEventListener('load', () => log.write('loaded: ' + summary()));
