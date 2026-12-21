// Checks a web UI against its SwiftUI prototype's spec (extract.mjs): for each screen, every control and text the
// prototype shows must be on the page with the same name and role, in the same place and size within a tolerance.
//
//   import { prototypeScreens, openScreen, compareWithPrototype, describeReport } from '@neocloud/tooling/prototype-spec';
//   for (const screen of prototypeScreens(appDir)) test(screen.id, async ({ page }) => {
//     await openScreen(page, screen, { api: myFixtures });
//     const report = await compareWithPrototype(page, screen);
//     expect(report.failures, describeReport(report)).toEqual([]);
//   });
//
// The page is opened as the installed web app sees the device (below the status bar, with the home indicator's inset),
// in the prototype's appearance, and its API is answered by the app's fixtures (the prototype's sample data), so the
// two show the same things. `web.mode: "browser"` instead gives the page the whole screen with the top inset too.
// Frames are compared in the screen's points: the page's are moved down by the status bar it sits below.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Default tolerances, in points. */
export const TOLERANCE = { position: 4, size: 4 };

/** The app's screens: each manifest entry (requirements/prototype/spec/screens.json) with its captured spec. */
export function prototypeScreens(appDir, device) {
  const root = typeof appDir === 'string' ? appDir : fileURLToPath(appDir);
  const specDir = join(root, 'requirements/prototype/spec');
  const manifest = JSON.parse(readFileSync(join(specDir, 'screens.json'), 'utf8'));
  const slug = (device ?? manifest.device ?? 'iPhone 16 Pro').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return manifest.screens.map(screen => {
    const file = join(specDir, slug, screen.id + '.json');
    const spec = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    return { ...screen, ignore: [...(manifest.ignore ?? []), ...(screen.ignore ?? [])], spec, screenshot: spec ? join(specDir, slug, spec.screenshot) : null };
  });
}

/** When the screen's prototype started (ms since 1970), for fixtures whose times count back from it, as the
 *  prototype's do; now when the spec doesn't say. */
export const prototypeNow = screen => screen.spec?.launchedAt ?? Date.now();

/**
 * Opens the web UI in the screen's state. `api(method, path, body)` answers the app's requests (return a value to
 * send as JSON, or { status, body }); a screen with `web.api: "fail"` gets 500s instead. `url` is the app's page.
 */
export async function openScreen(page, screen, { api, url = '/' } = {}) {
  const { device, appearance } = screen.spec;
  const top = origin(screen);
  await page.setViewportSize({ width: Math.round(device.width), height: Math.round(device.height - top) });
  await page.emulateMedia({ colorScheme: appearance === 'light' ? 'light' : 'dark', reducedMotion: 'reduce' });
  await page.route(/\/api\//, async route => {
    const request = route.request();
    if (screen.web?.api === 'fail') return route.fulfill({ status: 500, json: { error: 'The node didn’t answer.' } });
    const path = new URL(request.url()).pathname.replace(/^.*\/api\//, '');
    let body; try { body = request.postDataJSON(); } catch { body = undefined; }
    const answer = await api?.(request.method(), path, body);
    if (answer === undefined) return route.fulfill({ status: 404, json: { error: 'Not in the fixtures: ' + path } });
    if (answer && typeof answer === 'object' && 'status' in answer && 'body' in answer) return route.fulfill({ status: answer.status, json: answer.body });
    return route.fulfill({ json: answer });
  });
  // The prototype's clock: its sample times count back from when it started, so the page runs at that moment too.
  if (screen.spec.launchedAt) await page.clock.setFixedTime(new Date(screen.spec.launchedAt));
  await page.goto(url + (screen.web?.query ?? ''));
  await setSafeArea(page, { top: device.safeArea.top - top, bottom: device.safeArea.bottom });
  await page.waitForTimeout(800);
  for (const step of screen.web?.steps ?? []) {
    await webStep(page, step, top);
    await page.waitForTimeout(step.wait ? step.wait * 1000 : 700);
  }
  if (screen.spec.keyboard) await showKeyboard(page, screen);
}

/**
 * Safari's form bar (the previous, next and Done row) that iOS puts on the keyboard of every web page's text field, which
 * a native text field doesn't have: a web page's keyboard is this much taller than the prototype's.
 */
export const FORM_BAR_HEIGHT = 44;
/**
 * XCUITest's keyboard element is the keys alone: the prediction bar above them (44 pt on iPhone) is left out, so the
 * keyboard a person sees starts this much higher than the frame the spec records (539 pt, not 583, on iPhone 16 Pro).
 */
export const PREDICTION_BAR_HEIGHT = 44;
/** The top of the keyboard the prototype shows, in screen points. */
const nativeKeyboardTop = spec => spec.keyboard ? spec.keyboard[1] - PREDICTION_BAR_HEIGHT : Infinity;
const keyboards = new WeakMap();

/**
 * The prototype captured the keyboard up, so a text field there has focus. The page must have one focused too, and is
 * then given the keyboard as an installed web app gets it from iOS: the window and the visual viewport both shrink to
 * the space above it (innerHeight drops with visualViewport.height; the document keeps its height), which is what the
 * page has to follow to keep a composer on the keyboard. Chromium has no on-screen keyboard, so the two are overridden
 * and the viewport's resize event sent, as iOS sends it.
 */
async function showKeyboard(page, screen) {
  const top = origin(screen);
  // An installed web app's keyboard as iOS 18 gives it: on iPhone 16 Pro the page is left 432 pt (of 812), measured.
  const keyboardTop = nativeKeyboardTop(screen.spec) - FORM_BAR_HEIGHT;
  const focused = await page.evaluate(height => {
    let element = document.activeElement;
    while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
    const typing = !!element && (element.tagName === 'TEXTAREA' || element.isContentEditable
      || element.tagName === 'INPUT' && !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color'].includes(element.type));
    if (!typing) return false;
    const viewport = window.visualViewport;
    Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => height });
    Object.defineProperty(viewport, 'height', { configurable: true, get: () => height });
    viewport.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    return true;
  }, keyboardTop - top);
  keyboards.set(page, { focused, top: focused ? keyboardTop : Infinity });
  await page.waitForTimeout(500);
}

/** Where the page starts on the screen: below the status bar, as an installed web app's does. */
const origin = screen => (screen.web?.mode === 'browser' ? 0 : screen.spec.device.safeArea?.top ?? 0);

/** The device's safe area: Chromium's own env() override where it has one, else the kit's variables on the window. */
async function setSafeArea(page, { top = 0, bottom = 0 } = {}) {
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom, left: 0, right: 0 } });
  } catch {
    await page.evaluate(({ top, bottom }) => {
      const window = document.querySelector('nc-window');
      for (const [name, value] of [['--nc-safe-area-top', top], ['--nc-m-navigation-bar-top', top], ['--nc-safe-area-bottom', bottom]])
        window?.style.setProperty(name, value + 'px', 'important');
    }, { top, bottom });
  }
}

/** One web step: { click | longPress: { testid | role+name | text | label } }, { press: key }, { fill: { …, text } },
 *  { scroll: { …, y } } (scrolls the first scrolling box inside the target, through shadow roots), or
 *  { scrollTo: { …, top } } (scrolls what holds the target until its top is `top` points down the screen, as the
 *  prototype's swipe left it). */
async function webStep(page, step, origin = 0) {
  const target = spec => spec.testid ? page.getByTestId(spec.testid)
    : spec.role ? page.getByRole(spec.role, { name: spec.name, exact: true })
    : spec.label ? page.getByLabel(spec.label, { exact: true })
    : page.getByText(spec.text, { exact: true });
  if (step.click) await target(step.click).first().click();
  else if (step.longPress) { const box = await target(step.longPress).first().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up(); }
  else if (step.press) await page.keyboard.press(step.press);
  else if (step.fill) await target(step.fill).first().fill(step.fill.text);
  else if (step.scroll) await target(step.scroll).first().evaluate((root, y) => {
    const find = element => {
      const style = getComputedStyle(element);
      if (/(auto|scroll)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1) return element;
      for (const child of [...(element.shadowRoot?.children ?? []), ...element.children]) { const found = find(child); if (found) return found; }
      return null;
    };
    find(root)?.scrollBy(0, y);
  }, step.scroll.y);
  // The last match is the front-most (a sheet comes after the screen it covers).
  else if (step.scrollTo) await target(step.scrollTo).last().evaluate((element, top) => {
    // Up the flat tree: through the slot an element is shown in, then out of each shadow root.
    const up = node => node.assignedSlot ?? node.parentNode ?? node.host;
    for (let node = up(element); node; node = up(node)) {
      if (node.nodeType !== 1) continue;
      const style = getComputedStyle(node);
      if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
        node.scrollBy(0, element.getBoundingClientRect().top - top);
        return;
      }
    }
  }, step.scrollTo.top - origin);
}

/** What the page shows that a person could read or use, as collect() finds it, for the feature steps (prototype-features). */
export const pageNodes = page => page.evaluate(collect);

/** Everything the page shows that a person could read or use, through shadow roots, with its frame in points. */
function collect() {
  const ROLES = { BUTTON: 'button', 'NC-BUTTON': 'button', 'NC-BAR-BUTTON-ITEM': 'button', A: 'link', INPUT: 'textbox', TEXTAREA: 'textbox',
    'NC-TEXT-FIELD': 'textbox', 'NC-SEARCH-TEXT-FIELD': 'searchbox', 'NC-SWITCH': 'switch', 'NC-COLLECTION-VIEW-LIST-CELL': 'row',
    'NC-NAVIGATION-BAR': 'navigation', 'NC-TOOLBAR': 'toolbar', IMG: 'img', 'NC-IMAGE-VIEW': 'img', 'NC-MENU-ITEM': 'menuitem' };
  const out = [];
  const norm = text => text.replace(/\s+/g, ' ').trim();
  const INLINE = new Set(['B', 'STRONG', 'I', 'EM', 'CODE', 'A', 'SPAN', 'SMALL', 'MARK', 'SUB', 'SUP', 'BR', 'SLOT', 'WBR']);
  // Text through shadow roots, as a person reads it (hidden parts left out).
  const deepText = element => {
    if (element.nodeType === 3) return element.textContent;
    if (element.nodeType !== 1 || ['STYLE', 'SCRIPT', 'TEMPLATE'].includes(element.tagName) || element.getAttribute('aria-hidden') === 'true') return '';
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return '';
    const parts = [...(element.shadowRoot ? element.shadowRoot.childNodes : []), ...element.childNodes].map(deepText);
    return parts.join(style.display.startsWith('inline') ? '' : ' ');
  };
  // The box a run of text's characters take (not its element's, which may be wider or padded).
  const ICONS = new Set(['NC-IMAGE-VIEW', 'IMG', 'SVG', 'svg']);
  const union = rects => {
    const list = rects.filter(r => r && r.width > 0 && r.height > 0);
    if (!list.length) return null;
    const x = Math.min(...list.map(r => r.left)), y = Math.min(...list.map(r => r.top));
    return [x, y, Math.max(...list.map(r => r.right)) - x, Math.max(...list.map(r => r.bottom)) - y];
  };
  const textRects = (nodes, deep) => nodes.flatMap(node => {
    if (node.nodeType === 3) {
      if (!node.textContent.trim()) return [];
      const range = document.createRange(); range.selectNodeContents(node);
      // Lines its element clips (a title clamped to two lines) aren't drawn: only the lines inside it count.
      const parent = node.parentElement, clips = parent && getComputedStyle(parent).overflowY !== 'visible';
      const box = clips && parent.getBoundingClientRect();
      return [...range.getClientRects()].filter(q => !box || (q.top < box.bottom - 1 && q.bottom > box.top + 1));
    }
    if (!deep || node.nodeType !== 1 || node.getAttribute('aria-hidden') === 'true') return [];
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return [];
    return textRects([...(node.shadowRoot?.childNodes ?? []), ...node.childNodes], true);
  });
  // What a control shows: its text and pictures, through shadow roots.
  const contentRects = node => {
    if (node.nodeType === 3) return textRects([node], false);
    if (node.nodeType !== 1) return [];
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return [];
    if (ICONS.has(node.tagName)) return [node.getBoundingClientRect()];
    return [...(node.shadowRoot?.childNodes ?? []), ...node.childNodes].flatMap(contentRects);
  };
  // Whether the element is what's drawn on top at its middle (not a screen covered by the one pushed over it).
  const onTop = (element, r) => {
    const x = Math.min(Math.max(r.x + r.width / 2, 0), innerWidth - 1), y = Math.min(Math.max(r.y + r.height / 2, 0), innerHeight - 1);
    let hit = document.elementFromPoint(x, y);
    while (hit?.shadowRoot) { const inner = hit.shadowRoot.elementFromPoint(x, y); if (!inner || inner === hit) break; hit = inner; }
    for (let node = hit; node; node = node.parentNode ?? node.host) if (node === element) return true;
    for (let node = element; node; node = node.parentNode ?? node.host) if (node === hit) return true;
    return false;
  };
  const visit = (element, context) => {
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return;
    const hidden = context.hidden || element.getAttribute('aria-hidden') === 'true';
    const r = element.getBoundingClientRect();
    const role = element.getAttribute('role') || ROLES[element.tagName] || null;
    const own = norm([...element.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' '));
    const control = ['button', 'link', 'menuitem', 'switch', 'checkbox', 'tab', 'row', 'option', 'gridcell', 'listitem', 'cell'].includes(role);
    const name = norm(element.getAttribute('aria-label') || element.getAttribute('title') || element.getAttribute('alt')
      || element.getAttribute('text') || element.placeholder || (control ? deepText(element) : ''));
    // A run of text with inline parts (bold, code, a link) reads as one.
    const inlineOnly = !control && element.children.length > 0 && [...element.children].every(c => INLINE.has(c.tagName));
    const full = inlineOnly ? norm(deepText(element)) : '';
    const frame = [r.x, r.y, r.width, r.height].map(v => Math.round(v * 100) / 100);
    // Its text's own box; with a picture just before it, as a Label is drawn, the two together; a control's content.
    // Lines a clamp hides (a two-line preview) are left out: only what shows inside the element counts.
    const shown = list => list.filter(q => q.top < r.bottom - 1 && q.bottom > r.top + 1);
    const tbox = full ? union(shown(textRects([...element.childNodes], true))) : own ? union(shown(textRects([...element.childNodes], false))) : null;
    // A Label's picture: just before the element, or the element's own first child, before its text.
    const iconElement = element.previousElementSibling && ICONS.has(element.previousElementSibling.tagName) ? element.previousElementSibling
      : own && element.firstElementChild && ICONS.has(element.firstElementChild.tagName) ? element.firstElementChild : null;
    const icon = iconElement?.getBoundingClientRect() ?? null;
    const lbox = tbox && icon ? union([icon, { left: tbox[0], top: tbox[1], right: tbox[0] + tbox[2], bottom: tbox[1] + tbox[3], width: tbox[2], height: tbox[3] }]) : null;
    const cbox = control || role === 'textbox' || role === 'searchbox' ? union(contentRects(element)) : null;
    // Disabled is inherited: a cell's parts are as disabled as the cell.
    const disabled = context.disabled || element.matches(':disabled, [disabled], [aria-disabled="true"]');
    const next = { hidden, disabled, row: role === 'row' || role === 'listitem' ? frame : context.row };
    const inView = r.right > 0 && r.bottom > 0 && r.x < innerWidth && r.y < innerHeight;
    if (r.width > 0 && r.height > 0 && inView && (role || own || name || full)) {
      const top = role === 'navigation' || role === 'toolbar' || onTop(element, r);
      out.push({ index: out.length, tag: element.tagName.toLowerCase(), role, name, text: own, full, frame, hidden: hidden || !top,
        covered: !top, row: context.row, tbox, lbox, cbox,
        disabled,
        value: 'value' in element && typeof element.value === 'string' ? element.value : element.getAttribute('aria-valuetext') ?? undefined,
        placeholder: element.getAttribute('placeholder') ?? element.placeholder ?? undefined });
    }
    if (element.shadowRoot) for (const child of element.shadowRoot.children) visit(child, next);
    for (const child of element.children) visit(child, next);
  };
  visit(document.body, { hidden: false, disabled: false, row: null });
  return out;
}

const normalise = text => String(text ?? '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\s+/g, ' ').trim().toLowerCase();
const loose = text => normalise(text).replace(/[^\p{L}\p{N}]/gu, '');
const ignored = (screen, name) => name && (screen.ignore ?? []).some(rule => rule.startsWith('/') ? new RegExp(rule.slice(1, rule.lastIndexOf('/')), rule.slice(rule.lastIndexOf('/') + 1)).test(name) : rule === name);
const centre = f => [f[0] + f[2] / 2, f[1] + f[3] / 2];
const distance = (a, b) => { const [ax, ay] = centre(a), [bx, by] = centre(b); return Math.hypot(ax - bx, ay - by); };

/** The web node standing for a token: same name (or text), the role's kind, nearest the prototype's frame. A long
 *  text the web splits into parts (Markdown) is found by its opening part. */
function match(token, nodes) {
  // A text field with no label is known by its placeholder.
  const label = token.name || token.placeholder || '';
  const want = normalise(label);
  if (['navigation', 'toolbar'].includes(token.role)) {
    const same = nodes.filter(n => n.role === token.role);
    return same.sort((a, b) => distance(a.frame, token.frame) - distance(b.frame, token.frame))[0];
  }
  if (!want) return undefined;
  const same = text => text && (normalise(text) === want || loose(text) === loose(label));
  const matches = n => same(n.name) || same(n.text) || same(n.full) || (token.placeholder && normalise(n.placeholder) === normalise(token.placeholder));
  // XCUITest lists some things VoiceOver skips (an A–Z index): those may match what the web hides from it too, as long
  // as it is on screen.
  const visible = nodes.filter(n => !n.hidden && matches(n));
  // Where the prototype also lists a hidden thing beside a visible one of the same name (an index letter beside a
  // section's), the nearest wins.
  const named = nodes.filter(n => !n.covered && matches(n)).length > visible.length && !token.optional
    ? nodes.filter(n => !n.covered && matches(n)) : visible;
  const kind = { text: () => true, img: n => n.role === 'img' || n.tag === 'img' }[token.role]
    ?? (n => n.role === token.role || (token.role === 'searchbox' && n.role === 'textbox')
      || (token.role === 'button' && ['menuitem', 'link', 'row', 'option'].includes(n.role)));
  // A picture is matched only by a picture; anything else may be stood for by another kind of node with its name. A
  // text is stood for by text first (not a cell named after it).
  const texts = token.role === 'text' ? named.filter(n => same(n.text) || same(n.full)) : [];
  let pool = texts.length ? texts : named.filter(kind).length || token.optional ? named.filter(kind) : named;
  if (!pool.length && token.role === 'text' && want.length > 80)
    pool = nodes.filter(n => !n.hidden && (n.full || n.text).length >= 8 && want.startsWith(normalise(n.full || n.text)));
  const near = n => Math.min(...[n.frame, n.tbox, n.lbox, n.cbox].filter(Boolean).map(f => distance(f, token.frame)));
  return pool.sort((a, b) => near(a) - near(b))[0];
}

/**
 * Compares the open page with the screen's spec. Each token is ok, off (with how far, in points), missing, or skipped
 * (optional pictures and rows the web has no name for). Rows are compared through the texts inside them.
 */
export async function compareWithPrototype(page, screen, { tolerance: given = TOLERANCE } = {}) {
  // A screen may widen it, with its reason beside it in the manifest (`tolerance`, `$tolerance`).
  const tolerance = { ...given, ...screen.tolerance };
  // The page's frames, in the screen's points.
  const top = origin(screen);
  const moved = f => f && shift(f, top);
  // With the keyboard up, the page's keyboard is taller by Safari's form bar. On a screen whose content rides on the
  // keyboard (`aboveKeyboard`: a conversation's composer and the transcript above it) everything below the navigation
  // bar sits that much higher than the prototype's, so it is compared from the keyboard's top.
  const keyboard = keyboards.get(page);
  const lift = screen.spec.keyboard && screen.aboveKeyboard && keyboard?.focused ? FORM_BAR_HEIGHT : 0;
  const collected = (await page.evaluate(collect))
    // What the page's keyboard covers can't be seen.
    .filter(n => !keyboard || n.frame[1] + top + n.frame[3] / 2 <= keyboard.top)
    .map(n => ({ ...n, frame: moved(n.frame), row: moved(n.row), tbox: moved(n.tbox), lbox: moved(n.lbox), cbox: moved(n.cbox) }));
  // The navigation bar stays where it is; what is below it rides on the keyboard. What the prototype shows just below the
  // bar is under the page's bar instead, its keyboard being the taller.
  const barBottom = prototypeBarBottom(screen.spec);
  const onKeyboard = f => f && lift && f[1] >= barBottom - 1 ? shift(f, lift) : f;
  const nodes = collected
    .map(n => ({ ...n, frame: onKeyboard(n.frame), row: onKeyboard(n.row), tbox: onKeyboard(n.tbox), lbox: onKeyboard(n.lbox), cbox: onKeyboard(n.cbox) }));
  const results = [];
  const byToken = new Map();
  if (screen.spec.keyboard && !keyboard?.focused)
    results.push({ token: { role: 'keyboard', name: 'keyboard', frame: screen.spec.keyboard }, status: 'missing',
      detail: 'the prototype has a text field focused with the keyboard up; no text field on the page has focus' });
  // What the prototype's keyboard covers isn't on its screen.
  const keyboardTop = nativeKeyboardTop(screen.spec);
  for (const token of screen.spec.tokens) {
    if (token.role === 'row') continue;
    if (token.frame[1] + token.frame[3] / 2 > keyboardTop) { results.push({ token, status: 'skipped', detail: 'under the keyboard' }); continue; }
    if (ignored(screen, token.name || token.placeholder || "")) { results.push({ token, status: 'ignored' }); continue; }
    // Scrolled up under the bar: XCUITest still lists it, but neither screen shows it.
    if (underBar(screen.spec.tokens, token, lift ? barBottom + lift : undefined)) { results.push({ token, status: 'skipped', detail: 'under the bar' }); continue; }
    const node = match(token, nodes);
    if (!node) { results.push({ token, status: token.optional || !token.name && !token.placeholder && !['navigation', 'toolbar'].includes(token.role) ? 'skipped' : 'missing' }); continue; }
    byToken.set(token.id, node);
  }
  // How far the page sits from the prototype overall, for the report (each control is still compared where it is).
  const offset = pageOffset(screen.spec.tokens, byToken);
  for (const token of screen.spec.tokens) {
    const node = byToken.get(token.id);
    if (node) results.push(measure(token, node, tolerance));
  }
  // A row: the web row around the first text the prototype has in it.
  for (const token of screen.spec.tokens.filter(t => t.role === 'row')) {
    const inside = screen.spec.tokens.find(t => t.within === token.id && byToken.has(t.id) && byToken.get(t.id).row);
    if (!inside) { results.push({ token, status: 'skipped' }); continue; }
    const node = byToken.get(inside.id);
    results.push(measure(token, { ...node, frame: node.row, tbox: null, lbox: null, cbox: null, name: 'row of ' + inside.name }, tolerance, { x: false, width: false }));
  }
  const failures = results.filter(r => r.status === 'missing' || r.status === 'off' || r.status === 'state')
    .map(r => `${r.status} ${r.token.role} "${(r.token.name || r.token.placeholder || '').slice(0, 80)}"${r.detail ? ': ' + r.detail : ''}`);
  return { screen: screen.id, offset, results, failures, counts: count(results) };
}

function underBar(tokens, token, barBottom) {
  if (token.role === 'navigation' || token.within != null && tokens[token.within]?.role === 'navigation') return false;
  const bar = tokens.find(t => t.role === 'navigation');
  const bottom = barBottom ?? (bar ? bar.frame[1] + bar.frame[3] : null);
  return bottom != null && !bar?.frame.every((v, i) => v === token.frame[i]) && token.frame[1] + token.frame[3] / 2 < bottom;
}

/**
 * Where the prototype's navigation bar ends: its token's bottom, or, where XCUITest lists no bar (a conversation's
 * custom title), the lowest of the buttons that start in the bar's band below the status bar.
 */
function prototypeBarBottom(spec) {
  const bar = spec.tokens.find(t => t.role === 'navigation');
  if (bar) return bar.frame[1] + bar.frame[3];
  const top = spec.device.safeArea?.top ?? 0;
  const items = spec.tokens.filter(t => t.role === 'button' && t.frame[1] >= top && t.frame[1] < top + 44);
  return items.length ? Math.max(...items.map(t => t.frame[1] + t.frame[3])) : top + 44;
}

const shift = (f, dy, dx = 0) => [f[0] + dx, f[1] + dy, f[2], f[3]];
const median = values => { const s = [...values].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

/** How far the page as a whole sits from the prototype: the median of each control's and text's offset. */
function pageOffset(tokens, byToken) {
  const pairs = tokens.filter(t => byToken.has(t.id) && t.role !== 'navigation' && t.role !== 'toolbar').map(t => [t.frame, byToken.get(t.id).frame]);
  const dy = median(pairs.map(([p, w]) => (w[1] + w[3] / 2) - (p[1] + p[3] / 2)));
  const dx = median(pairs.filter(([p, w]) => Math.abs(p[2] - w[2]) < 0.4 * p[2]).map(([p, w]) => w[0] - p[0]));
  return { x: Math.abs(dx) > 1 ? dx : 0, y: Math.abs(dy) > 1 ? dy : 0 };
}

function measure(token, node, tolerance, axes = {}) {
  const [x, y, w, h] = token.frame;
  const off = [];
  let used = node.frame;
  // A frame as wide as a row (SwiftUI gives a row's text or control the whole row) places it only by its middle line.
  const rowWide = w >= 300 && x <= 40 && token.role !== 'row' && token.role !== 'navigation' && token.role !== 'toolbar';
  if (token.role === 'navigation') {
    // The bars differ in what they hold (the web's search field is in the page): only that there is one is checked.
  } else if (token.role === 'toolbar') {
    // The web's toolbar runs on under the home indicator: its top edge is what's compared.
    if (Math.abs(node.frame[1] - y) > tolerance.position) off.push(`top ${Math.round(node.frame[1] - y)}`);
  } else if (token.role === 'text' || token.role === 'button' || token.role === 'link' || token.role === 'menuitem' || token.role === 'switch' || token.role === 'img') {
    // Compared by what is drawn: a text by its characters (or, drawn as a Label, with its picture), a control by its
    // text and pictures. Of those boxes, the one nearest the prototype's frame stands for it.
    const boxes = (token.role === 'text' ? [node.tbox, node.lbox] : [node.cbox]).filter(Boolean);
    if (!boxes.length) boxes.push(node.frame);
    const score = f => Math.abs(f[0] - x) + Math.abs(f[1] + f[3] / 2 - (y + h / 2)) + Math.abs(f[3] - h);
    used = boxes.sort((p, q) => score(p) - score(q))[0];
    const [nx, ny, nw, nh] = used;
    const [cx, cy] = centre(token.frame), [ncx, ncy] = centre(used);
    if (token.role === 'text' && rowWide && h > 1.3 * nh) {
      // A header's or footer's frame takes its insets too: the text must lie inside it.
      if (ny < y - tolerance.position || ny + nh > y + h + tolerance.position) off.push(`outside its frame (top ${Math.round(ny - y)})`);
    } else if (token.role === 'text' && !rowWide && (h > 1.3 * nh || nh > 1.3 * h)) {
      // A text given more lines than it fills (a two-line preview), or clamped to fewer than it has: its first line
      // is where it starts.
      if (Math.abs(ny - y) > tolerance.position) off.push(`top ${Math.round(ny - y)}`);
    } else if (rowWide && h > 2 * nh) {
      // A whole cell of SwiftUI's (a picture with its button) stands for a smaller control: it must lie inside it.
      if (ny < y - tolerance.position || ny + nh > y + h + tolerance.position) off.push(`outside its cell (y ${Math.round(ny - y)})`);
    } else if (Math.abs(ncy - cy) > tolerance.position) off.push(`y ${Math.round(ncy - cy)}`);
    if (!rowWide) {
      // Type and padding differ a little: placed by the leading edge, the middle or the trailing edge, whichever it keeps.
      const dx = Math.min(Math.abs(nx - x), Math.abs(ncx - cx), Math.abs(nx + nw - (x + w)));
      if (dx > tolerance.position) off.push(`x ${Math.round(nx - x)}`);
    }
  } else if (rowWide) {
    const dy = node.frame[1] + node.frame[3] / 2 - (y + h / 2);
    if (Math.abs(dy) > tolerance.position) off.push(`y ${Math.round(dy)}`);
  } else {
    const [nx, ny, nw, nh] = node.frame;
    if (axes.x !== false && Math.abs(nx - x) > tolerance.position) off.push(`x ${Math.round(nx - x)}`);
    if (axes.y !== false && Math.abs(ny - y) > tolerance.position) off.push(`y ${Math.round(ny - y)}`);
    if (axes.width !== false && Math.abs(nw - w) > tolerance.size) off.push(`width ${Math.round(nw - w)}`);
    if (axes.height !== false && Math.abs(nh - h) > tolerance.size) off.push(`height ${Math.round(nh - h)}`);
  }
  const result = { token, node: { tag: node.tag, role: node.role, name: node.name || node.text || node.full, frame: used }, status: off.length ? 'off' : 'ok' };
  if (off.length) result.detail = off.join(', ') + ` (prototype ${fmt(token.frame)}, web ${fmt(used)})`;
  // A control the prototype dims must be dimmed on the web, and the other way round.
  if (result.status === 'ok' && ['button', 'textbox', 'switch'].includes(token.role) && !!token.disabled !== !!node.disabled) {
    result.status = 'state'; result.detail = token.disabled ? 'enabled on the web, disabled in the prototype' : 'disabled on the web, enabled in the prototype';
  }
  return result;
}

const fmt = f => f.map(v => Math.round(v)).join(',');
const count = results => results.reduce((all, r) => ({ ...all, [r.status]: (all[r.status] ?? 0) + 1 }), {});

/** Keeps a screen's report and the web's screenshot beside the prototype's, in `dir` (the app's build/spec). */
export async function saveReport(page, report, dir) {
  const root = typeof dir === 'string' ? dir : fileURLToPath(dir);
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, report.screen + '.json'), JSON.stringify(report, null, 1) + '\n');
  await page.screenshot({ path: join(root, report.screen + '.web.png') });
}

/** The report as text: the counts, then each failure. */
export function describeReport(report) {
  const counts = Object.entries(report.counts).map(([k, v]) => `${v} ${k}`).join(', ');
  return `${report.screen}: ${counts}\n` + report.failures.map(line => '  ' + line).join('\n');
}
