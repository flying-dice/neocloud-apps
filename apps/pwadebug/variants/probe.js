// An install or layout variant's page: the live readout, the edge colour controls and the shared log, without the kit,
// so what the configuration (or the frame, <body data-layout>) alone does shows. The page names its variant on
// <body data-variant>.
import { describe, summary, watch } from './measure.js';
import { createLog } from './log.js';
import { COLOURS, setThemeColor, setPageBackground, showBands, replaceBands, removeBands, resetEdges } from './edges.js';

const { variant, title, about } = document.body.dataset;
const log = createLog({ page: 'variant:' + variant, endpoint: '../api/log' });

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const readout = el('dl');
const lines = el('div', { className: 'log' });
const render = () => {
  readout.replaceChildren(...describe().flatMap(([label, value]) => [el('dt', {}, label), el('dd', {}, value)]));
};
const showLog = entries => { lines.textContent = entries.slice(-12).map(e => new Date(e.at).toLocaleTimeString() + '  ' + e.text).join('\n'); };

let colour = COLOURS[0].value;
const colourButtons = COLOURS.map(c => {
  const button = el('button', { type: 'button', textContent: c.name });
  button.style.borderLeft = `14px solid ${c.value}`;
  button.addEventListener('click', () => {
    colour = c.value;
    colourButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  });
  return button;
});
colourButtons[0].setAttribute('aria-pressed', 'true');

const action = (label, run) => {
  const button = el('button', { type: 'button', textContent: label });
  button.addEventListener('click', () => { run(colour); log.write(`${label}${run.length ? ' ' + colour : ''}`); setTimeout(render, 50); });
  return button;
};

// What every variant shows: what it is, the live readout, the colour controls and the log.
const panel = [
  el('p', {}, about),
  el('p', {}, 'To compare it, open this page in Safari, then Share › Add to Home Screen. ', el('a', { href: '../' }, 'Back to PWA Debug')),
  readout,
  el('fieldset', {}, el('legend', {}, 'Colour'), ...colourButtons),
  el('fieldset', {}, el('legend', {}, 'Set'),
    action('Set theme-color', setThemeColor), action('Set page background', setPageBackground),
    action('Show bands', showBands), action('Replace bands', replaceBands),
    action('Remove bands', () => removeBands()), action('Reset', () => resetEdges())),
  el('fieldset', {}, el('legend', {}, 'Log'),
    action('Log snapshot', () => log.write('snapshot: ' + summary()))),
  lines,
];
const markers = [el('div', { className: 'marker' }), el('div', { className: 'marker bottom' })];

const { layout } = document.body.dataset;
if (!layout) {
  document.body.append(...markers, el('h1', {}, title), ...panel);
} else {
  // A layout variant: the same panel inside an app's frame, with a text field (for the keyboard) and enough rows to
  // scroll. 'inner' scrolls a box inside a fixed frame; the others let the page itself scroll.
  const field = el('input', { type: 'text', placeholder: 'Tap to open the keyboard' });
  field.addEventListener('focus', () => log.write('field focused'));
  const rows = Array.from({ length: 40 }, (_, i) => el('div', { className: 'row' }, `Row ${i + 1}`));
  const bar = el('header', { className: 'bar' }, el('span', {}, title));
  const content = el('main', { className: 'content' }, ...panel, el('h2', {}, 'Keyboard'), field, el('h2', {}, 'Rows'), ...rows);
  if (layout === 'inner') {
    const scroller = el('div', { className: 'scroller' }, content);
    let quiet = 0;
    scroller.addEventListener('scroll', () => { clearTimeout(quiet); quiet = setTimeout(() => log.write('inner scroll at ' + Math.round(scroller.scrollTop)), 300); });
    document.body.append(el('div', { className: 'frame' }, bar, scroller));
  } else {
    let quiet = 0;
    addEventListener('scroll', () => { clearTimeout(quiet); quiet = setTimeout(() => log.write('page scroll at ' + Math.round(scrollY)), 300); });
    document.body.append(bar, content);
    if (layout === 'tabs') {
      document.body.append(el('nav', { className: 'tabbar' }, ...['Home', 'Search', 'Settings'].map(name => el('button', { type: 'button' }, name))));
    }
  }
  document.body.append(...markers);
}

render();
log.subscribe(showLog);
showLog(log.entries);
log.write('loaded: ' + summary());
let pending = 0;
watch(reason => {
  render();
  // A burst of changes (the keyboard, a rotation) makes one entry, with the state it settled in.
  clearTimeout(pending);
  pending = setTimeout(() => log.write(reason + ': ' + summary()), 300);
});
