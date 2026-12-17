/**
 * A Framework7 Segmented as one Tab stop: its selected segment. The arrow keys, Home and End select and focus the
 * neighbouring segment, as a native segmented control and the ARIA tab and radio patterns do. Use as
 * `onkeydown={event => segmentKeys(event, index, count, select)}` on the Segmented; `select(next)` changes the value.
 */
export function segmentKeys(event, index, count, select) {
  const steps = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  let next;
  if (event.key in steps) next = (index + steps[event.key] + count) % count;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = count - 1;
  else return;
  event.preventDefault();
  const group = event.currentTarget;
  select(next);
  // After the selection has moved the Tab stop.
  queueMicrotask(() => group.querySelectorAll('[data-segment]')[next]?.focus());
}
