<script>
  import { untrack } from 'svelte';
  import { keyboardShowing } from './keyboard.js';
  import { appOf } from './registry.svelte.js';
  import { desktop, focus, front, openMenu, save, setMode, settle, views, watchApp } from './desktop.svelte.js';
  import { frameOf, isSplit, snapBox, zoneAt } from './layout.js';
  import { phone } from './viewport.svelte.js';
  import Glyph from './components/atoms/Glyph.svelte';

  /** One open app: a bar to move it by with its ••• menu, the app's iframe, and a corner to resize it from. */
  let { win } = $props();

  const app = $derived(appOf(win.id));
  const title = $derived(app?.title ?? win.id);
  // The iframe keeps the address it opened with, so a registry refresh never reloads the app.
  const url = untrack(() => appOf(win.id)?.url) ?? 'about:blank';
  const frame = $derived(frameOf(win, desktop.stage.w, desktop.stage.h, phone.current));
  const isFront = $derived(front() === win);
  const menuOpen = $derived(desktop.menus.some((menu) => menu.id === win.id && !menu.dismissed));

  let element;
  let menuButton;
  let iframe;
  // A phone may restore a stack of many windows. Loading their editors
  // behind the front app can summon the keyboard and steal its focus.
  // Load each one on its first appearance and keep it alive thereafter.
  let started = $state(false);
  $effect(() => {
    if (isFront || !phone.current) started = true;
  });

  let appRoot = $state.raw(null);
  /** The app's document whenever the launcher can see into it (same origin), contract or not: the keyboard needs it. */
  let appDoc = $state.raw(null);
  let grabber;
  /** The phone's top inset as the app should see it: the status bar and the fade above its bar (--app-top). */
  let appTop = $state(0);
  $effect(() => {
    if (!grabber) return;
    const measure = () => { appTop = phone.current ? grabber.offsetHeight : 0; };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grabber);
    return () => observer.disconnect();
  });

  // A phone runs the app full screen from the top of the screen, as an iPhone app. The app makes room for the status bar
  // itself (WebKit hands a frame the screen's safe area), so tell it how much room: the status bar and iOS's fade. The
  // kit's window and Framework7 both read their top inset from a variable, which this sets over their own.
  $effect(() => {
    const doc = appDoc;
    if (!doc?.head) return;
    let style = doc.getElementById('nc-launcher-insets');
    if (!appTop) { style?.remove(); return; }
    if (!style) {
      style = doc.createElement('style');
      style.id = 'nc-launcher-insets';
      doc.head.append(style);
    }
    style.textContent = `
      :root { --f7-safe-area-top: ${appTop}px !important; }
      nc-window[screen], [nc-window][screen] {
        --nc-safe-area-top: ${appTop}px !important;
        --nc-m-navigation-bar-top: calc(${appTop}px - 5.67px) !important;
      }`;
  });

  // The phone menu stays tappable after the hint fades. Restart the hint when
  // the app loads, comes back from Home, or the installed launcher resumes.
  let hint = $state(false);
  let timeout;
  function reveal() {
    clearTimeout(timeout);
    hint = true;
    timeout = setTimeout(() => { hint = false; }, 1800);
  }
  $effect(() => {
    if (!phone.current || !isFront || menuOpen) return;
    reveal();
    document.addEventListener('visibilitychange', reveal);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', reveal);
    };
  });

  // Only a same-origin document with the starter's frame contract shares its top bar.
  function loaded(event) {
    if (phone.current && isFront) reveal();
    const child = event.currentTarget;
    const root = child.contentDocument?.documentElement;
    appDoc = child.contentDocument ?? null;
    appRoot = root && getComputedStyle(root).getPropertyValue('--nc-frame-version').trim() === '1' ? root : null;
    if (appRoot) {
      // The iframe already sits inside the phone's horizontal safe area. In
      // standalone WebKit the embedded document can still report both insets.
      // Framework7 panels and split panes can reset them below the root.
      const doc = appRoot.ownerDocument;
      const insets = doc.createElement('style');
      insets.textContent = `
        /* Older frame-aware apps leave a window button's width on the right. */
        :root.ios[data-nc-frame="phone"] { --nc-menu: 0px; }
        :root[data-nc-frame="phone"],
        :root[data-nc-frame="phone"] :is(.page, .navbar, .toolbar, .list) {
          --f7-safe-area-left: 0px;
          --f7-safe-area-right: 0px;
        }
      `;
      doc.head.append(insets);
    }
    watchApp(child);
  }

  $effect(() => {
    if (appRoot) appRoot.dataset.ncFrame = phone.current ? 'phone' : 'window';
  });

  // WebKit doesn't shrink a child visualViewport for the keyboard. Size the front iframe
  // to the visible part of its window, leaving the stored frame and pinch zoom alone.
  let keyboardInset = $state(0);
  let pan = $state(0);
  $effect(() => {
    const viewport = window.visualViewport;
    if (!appDoc || !isFront || !viewport) {
      keyboardInset = pan = 0;
      return;
    }
    const { y, h } = frame;
    const doc = appDoc;
    const update = () => {
      // An installed iPhone can pan the top of a focused iframe under the
      // status bar. Keep the toolbar in view as well as the text insertion point.
      // After a turn WebKit can report the old keyboard height even after a
      // search field unmounts. A heading receiving focus needs the full frame.
      // The focused field may sit inside custom elements' shadow roots (the UI kit's text fields): look through them.
      let active = doc.activeElement;
      while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
      const editing = active?.isContentEditable || active?.matches('input, textarea, select, iframe');
      const keyboard = editing && keyboardShowing(viewport);
      // An installed iPhone web app shrinks the page and then scrolls it to reveal the field, carrying the window's top
      // (its bar and the app's own bar) off the screen. The window shrinks instead, so the page stays where it is.
      if (keyboard && (window.scrollY || window.scrollX)) window.scrollTo(0, 0);
      const top = element.parentElement.offsetTop + y;
      const visibleTop = viewport.offsetTop;
      pan = keyboard ? Math.max(0, visibleTop - top) : 0;
      keyboardInset = keyboard ? Math.max(0, top + h - visibleTop - viewport.height) : 0;
    };
    update();
    // Recheck after focus settles, including moves between two inputs.
    let pending;
    const onFocus = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(update);
    };
    doc.addEventListener('focusin', onFocus);
    doc.addEventListener('focusout', onFocus);
    window.addEventListener('scroll', update);
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      cancelAnimationFrame(pending);
      doc.removeEventListener('focusin', onFocus);
      doc.removeEventListener('focusout', onFocus);
      window.removeEventListener('scroll', update);
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  });

  let dragging = $state(false);

  $effect(() => {
    const view = { element, menu: menuButton, iframe };
    views.set(win.id, view);
    return () => { if (views.get(win.id) === view) views.delete(win.id); };
  });

  function toggleFullScreen(event) {
    if (!event.target.closest('.window-menu')) setMode(win.id, win.mode === 'fullscreen' ? 'float' : 'fullscreen');
  }

  /** Move the window by its bar, or resize it from its corner. Iframes don't take the pointer meanwhile. */
  function drag(kind) {
    return (event) => {
      if (event.button !== 0 || event.target.closest('.window-menu') || phone.current) return;
      event.preventDefault();
      const handle = event.currentTarget;
      const stage = element.parentElement;
      settle(win);
      const start = { x: event.clientX, y: event.clientY, wx: win.x, wy: win.y, ww: win.w, wh: win.h };
      // dragging a full-screen or split window out of place floats it again, under the pointer
      if (kind === 'move' && win.mode !== 'float') {
        const rect = element.getBoundingClientRect();
        const origin = stage.getBoundingClientRect();
        win.mode = 'float';
        win.w = Math.min(win.w || 900, rect.width);
        win.h = Math.min(win.h || 640, rect.height);
        start.wx = win.x = event.clientX - origin.left - win.w / 2;
        start.wy = win.y = rect.top - origin.top;
        start.ww = win.w;
        start.wh = win.h;
      }
      handle.setPointerCapture(event.pointerId);
      dragging = true;
      desktop.dragging = true;
      let zone = null;
      const moveTo = (move) => {
        const dx = move.clientX - start.x, dy = move.clientY - start.y;
        if (kind === 'resize') {
          win.w = start.ww + dx;
          win.h = start.wh + dy;
          return;
        }
        win.x = start.wx + dx;
        win.y = start.wy + dy;
        const r = stage.getBoundingClientRect();
        zone = zoneAt(move.clientX - r.left, move.clientY - r.top, r.width, r.height);
        const box = zone && snapBox(zone, r.width, r.height);
        // under the window being dragged (it comes first in the stage, so the same layer draws it below), over the rest
        if (box) desktop.snap = { box, z: win.z, shown: true };
        else desktop.snap.shown = false;
      };
      const end = (up) => {
        if (up.pointerId !== event.pointerId) return;
        handle.removeEventListener('pointermove', moveTo);
        handle.removeEventListener('pointerup', end);
        handle.removeEventListener('pointercancel', end);
        dragging = false;
        desktop.dragging = false;
        desktop.snap.shown = false;
        if (zone && up.type === 'pointerup') {
          // it floats again where it was picked up
          win.x = start.wx;
          win.y = start.wy;
          setMode(win.id, zone);
        } else {
          settle(win);
        }
        save();
      };
      handle.addEventListener('pointermove', moveTo);
      handle.addEventListener('pointerup', end);
      handle.addEventListener('pointercancel', end);
    };
  }
</script>

<article class="window" class:front={isFront} class:minimized={win.minimized} class:fullscreen={win.mode === 'fullscreen'}
  class:split={isSplit(win.mode)} class:animating={win.animating} class:dragging data-testid="window-{win.id}"
  aria-label={title} bind:this={element} onpointerdowncapture={() => focus(win.id)}
  style:left="{frame.x}px" style:top="{frame.y + pan}px" style:width="{frame.w}px" style:height="{Math.max(0, frame.h - pan)}px"
  style:z-index={win.z} style:--app-surface={win.surface || null}>
  <!-- The bar moves the window by pointer; keyboard users choose a layout from its ••• menu. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header class="grabber" class:integrated={!!appRoot} bind:this={grabber} ondblclick={toggleFullScreen} onpointerdown={drag('move')}>
    <button type="button" class="window-menu" class:hint aria-label="{title}: window menu" aria-haspopup="menu" tabindex="0"
      aria-expanded={menuOpen ? 'true' : 'false'} bind:this={menuButton}
      onclick={(event) => { event.stopPropagation(); openMenu(win.id, event.currentTarget); }}>
      <Glyph name="ellipsis" size={20} />
    </button>
  </header>
  <iframe src={started ? url : undefined} {title} inert={win.minimized || (phone.current && !isFront)} allow="clipboard-read; clipboard-write; fullscreen" referrerpolicy="same-origin"
    bind:this={iframe} onload={loaded} style:margin-bottom="{keyboardInset}px"></iframe>
  <div class="resize" aria-hidden="true" onpointerdown={drag('resize')}></div>
</article>

<style>
  .window {
    position: absolute; pointer-events: auto; display: flex; flex-direction: column; border-radius: var(--window-radius);
    overflow: hidden; background: #fff; box-shadow: 0 18px 50px rgb(0 0 0 / 0.35), 0 0 0 0.5px rgb(0 0 0 / 0.25);
    transition: box-shadow 0.15s;
  }
  .window.front { box-shadow: 0 24px 70px rgb(0 0 0 / 0.45), 0 0 0 0.5px rgb(0 0 0 / 0.3); }
  .window.minimized { display: none; }
  .window.animating { transition: left 0.22s ease, top 0.22s ease, width 0.22s ease, height 0.22s ease, box-shadow 0.15s; }
  /* No title: the bar is part of the window, in the app's white with no line between them. */
  .grabber {
    flex: none; height: 24px; display: flex; align-items: center; justify-content: center; padding: 0 10px;
    cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none; background: #fff;
    color: var(--ink);
  }
  .window-menu {
    all: unset; cursor: pointer; padding: 2px 8px; border-radius: 9px; line-height: 1; color: currentColor;
  }
  .window-menu:hover, .window-menu:focus-visible { background: rgb(128 128 128 / 0.16); }
  .window-menu:focus-visible { outline: 2px solid var(--tint); outline-offset: 0; }
  .window-menu :global(.glyph) { display: block; }
  iframe { flex: 1; min-height: 0; width: 100%; border: 0; background: #fff; }
  .window.dragging iframe, :global(.stage.busy) iframe { pointer-events: none; }
  /* the iPadOS corner grip: a short, bold arc that follows the window's corner, 4 px inside it */
  .resize { position: absolute; right: 0; bottom: 0; width: 36px; height: 36px; cursor: nwse-resize; touch-action: none; z-index: 2; }
  .resize::after {
    content: ""; position: absolute; right: 4px; bottom: 4px; width: 24px; height: 24px;
    border-right: 5px solid #757579; border-bottom: 5px solid #757579;
    border-bottom-right-radius: calc(var(--window-radius) - 4px); pointer-events: none;
  }
  .window.fullscreen .resize, .window.split .resize { display: none; }
  @media (prefers-color-scheme: dark) {
    .window, .grabber, iframe { background: #000; }
    .grabber { color: #fff; }
  }
  @media (prefers-reduced-motion: reduce) {
    .window.animating { transition: none; }
  }

  /* A phone, upright or on its side: one app at a time, full screen like an iPhone app, from the top of the screen to the
     bottom. The app keeps the status bar and the fade clear itself (--app-top, handed to it above); the ••• floats in that
     space, between the status bar and the app's bar, over the app's own colour. */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .window:not(.front) { display: none; }
    .window, .window.front { border-radius: 0; box-shadow: none; }
    .resize { display: none; }
    .window .grabber {
      position: absolute; inset: 0 0 auto; z-index: 1; box-sizing: border-box; height: var(--app-top);
      padding: var(--safe-top) 0 0; background: transparent; pointer-events: none; align-items: stretch;
    }
    .window-menu {
      display: grid; place-items: center; padding: 0; width: 56px; height: 100%; pointer-events: auto;
      color: var(--app-ink, var(--ink)); touch-action: manipulation;
    }
    .window-menu, .window-menu:hover, .window-menu:focus-visible { background: transparent; }
    /* Installed iOS ignores taps on a fully transparent button. Fade only its glyph. */
    .window-menu :global(.glyph) {
      pointer-events: none; opacity: 0; transition: opacity 320ms ease-out;
    }
    .window-menu:is(.hint, :focus-visible, :active, [aria-expanded="true"]) :global(.glyph) {
      opacity: 0.68; transition-duration: 0ms;
    }
    .window .grabber.integrated { position: relative; z-index: 1; height: var(--fade-top); padding: 0; background: var(--app-surface, #fff); }
    /* The iframe owns its entire toolbar, including the trailing edge. */
    .integrated + iframe {
      width: calc(100% - var(--safe-left) - var(--safe-right));
      margin-inline: var(--safe-left) var(--safe-right);
    }
    .integrated .window-menu {
      position: absolute; top: 100%; left: 50%; transform: translateX(-50%);
    }
    /* The dots clear the title. In landscape iOS takes taps at the very top of
       the display, so use the space just below the title in the same toolbar. */
    .integrated .window-menu :global(.glyph) { transform: translateY(-16px); }
    @media (orientation: landscape) {
      .integrated .window-menu { height: 52px; }
      .integrated .window-menu :global(.glyph) { transform: translateY(12px); }
    }
    @media (hover: hover) {
      .window-menu:hover :global(.glyph) { opacity: 1; transition-duration: 0ms; }
    }
    @media (prefers-reduced-motion: reduce) {
      .window-menu :global(.glyph) { transition: none; }
    }
    .window, .grabber, iframe { background: var(--app-surface, #fff); }
  }
  @media (width < 700px) and (prefers-color-scheme: dark), (height < 500px) and (pointer: coarse) and (prefers-color-scheme: dark) {
    .window, .grabber, iframe { background: var(--app-surface, #000); }
  }
</style>
