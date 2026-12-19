// What the browser reports about the page's geometry and colours, as one snapshot. Plain JavaScript with no imports:
// the app bundles it, and the build copies it next to the install variants, which load it as it is.

let probe;
/** The four safe-area insets, read from an element whose padding is env(safe-area-inset-*). */
function safeArea() {
  if (!probe) {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position: fixed; left: 0; top: 0; width: 0; height: 0; visibility: hidden; pointer-events: none; '
      + 'padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);';
    document.body.append(probe);
  }
  const style = getComputedStyle(probe);
  const px = value => Math.round(parseFloat(value) * 100) / 100;
  return { top: px(style.paddingTop), right: px(style.paddingRight), bottom: px(style.paddingBottom), left: px(style.paddingLeft) };
}

/** The theme-color that applies: the first meta whose media matches (or that has none). */
function themeColor() {
  const metas = [...document.querySelectorAll('meta[name="theme-color"]')];
  const meta = metas.find(m => !m.media || matchMedia(m.media).matches);
  return meta ? meta.content : 'none';
}

const round = value => Math.round(value * 100) / 100;

export function measure() {
  const viewport = window.visualViewport;
  const standaloneMode = matchMedia('(display-mode: standalone)').matches;
  const win = document.querySelector('ui-window');
  return {
    displayMode: standaloneMode ? 'standalone' : matchMedia('(display-mode: fullscreen)').matches ? 'fullscreen' : 'browser',
    navigatorStandalone: navigator.standalone === undefined ? 'n/a' : String(navigator.standalone),
    inner: `${innerWidth} × ${innerHeight}`,
    client: `${document.documentElement.clientWidth} × ${document.documentElement.clientHeight}`,
    visualViewport: viewport ? `${round(viewport.width)} × ${round(viewport.height)} at ${round(viewport.offsetLeft)}, ${round(viewport.offsetTop)}` : 'n/a',
    screen: `${screen.width} × ${screen.height}`,
    safeArea: safeArea(),
    pixelRatio: devicePixelRatio,
    appearance: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    orientation: screen.orientation?.type ?? (innerWidth > innerHeight ? 'landscape' : 'portrait'),
    themeColor: themeColor(),
    pageBackground: getComputedStyle(document.documentElement).backgroundColor,
    bodyBackground: getComputedStyle(document.body).backgroundColor,
    kitWindow: win ? `${Math.round(win.getBoundingClientRect().height)} pt${win.style.height ? ' (set ' + win.style.height + ')' : ''}${win.hasAttribute('keyboard-visible') ? ', keyboard up' : ''}` : 'none',
    userAgent: navigator.userAgent,
  };
}

/** The snapshot as [label, value] pairs, in reading order. */
export function describe(m = measure()) {
  const s = m.safeArea;
  return [
    ['Display mode', m.displayMode],
    ['navigator.standalone', m.navigatorStandalone],
    ['Window (inner)', m.inner],
    ['Document (client)', m.client],
    ['Visual viewport', m.visualViewport],
    ['Screen', m.screen],
    ['Safe area', `top ${s.top} · right ${s.right} · bottom ${s.bottom} · left ${s.left}`],
    ['Pixel ratio', String(m.pixelRatio)],
    ['Appearance', m.appearance],
    ['Orientation', m.orientation],
    ['theme-color', m.themeColor],
    ['Page background', m.pageBackground],
    ['Body background', m.bodyBackground],
    ['Kit window', m.kitWindow],
    ['User agent', m.userAgent],
  ];
}

/** One line for the log: every value but the user agent, which the log's session line carries. */
export function summary(m = measure()) {
  return describe(m).filter(([label]) => label !== 'User agent').map(([label, value]) => `${label}: ${value}`).join('; ');
}

/**
 * Calls `changed(reason)` whenever something the snapshot reads may have changed. Returns a function that stops it.
 */
export function watch(changed) {
  const viewport = window.visualViewport;
  const media = ['(display-mode: standalone)', '(prefers-color-scheme: dark)', '(orientation: portrait)'].map(q => matchMedia(q));
  const on = [
    [window, 'resize'], [window, 'orientationchange'], [window, 'pageshow'], [document, 'visibilitychange'],
    [document, 'focusin'], [document, 'focusout'], [viewport, 'resize'], [viewport, 'scroll'],
  ].filter(([target]) => target);
  const handlers = on.map(([target, type]) => {
    const handler = () => changed(type === 'visibilitychange' ? 'visibility ' + document.visibilityState : type);
    target.addEventListener(type, handler);
    return () => target.removeEventListener(type, handler);
  });
  const mediaHandlers = media.map(list => {
    const handler = () => changed('media ' + list.media + (list.matches ? ' on' : ' off'));
    list.addEventListener('change', handler);
    return () => list.removeEventListener('change', handler);
  });
  return () => [...handlers, ...mediaHandlers].forEach(stop => stop());
}
