<script>
  import { untrack } from 'svelte';
  import { appOf } from './registry.svelte.js';
  import { desktop, focus, front, openMenu, save, setMode, settle, views, watchApp } from './desktop.svelte.js';
  import { frameOf, isSplit, snapBox, zoneAt } from './layout.js';
  import { phone } from './viewport.svelte.js';
  import Icon from 'framework7-svelte/components/icon.svelte';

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

  // The phone menu stays tappable after the hint fades. Restart the hint when
  // the app loads, comes back from Home, or the installed launcher resumes.
  let hint = $state(false);
  let timeout;
  // With Reduce Motion the dots hold longer and don't animate (the stylesheet drops the fade).
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function reveal() {
    clearTimeout(timeout);
    hint = true;
    timeout = setTimeout(() => { hint = false; }, still.matches ? 4000 : 1800);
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
    if (!appRoot || !isFront || !viewport) {
      keyboardInset = pan = 0;
      return;
    }
    const { y, h } = frame;
    const doc = appRoot.ownerDocument;
    const update = () => {
      // An installed iPhone can pan the top of a focused iframe under the
      // status bar. Keep the toolbar in view as well as the text insertion point.
      const top = element.parentElement.offsetTop + y;
      const visibleTop = viewport.offsetTop;
      // After a turn WebKit can report the old keyboard height even after a
      // search field unmounts. A heading receiving focus needs the full frame.
      const active = doc.activeElement;
      const editing = active?.isContentEditable || active?.matches('input, textarea, select, iframe');
      const keyboard = editing && viewport.scale === 1 &&
        viewport.height < document.getElementById('app').clientHeight - 1;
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
        // the stage draws it above every window, the one being dragged included
        if (box) desktop.snap = { box, shown: true };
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
  style:z-index={win.z} style:--reach="{Math.max(0, -frame.x)}px" style:--app-surface={win.surface || null}>
  <!-- The bar moves the window by pointer; keyboard users choose a layout from its ••• menu. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header class="grabber" class:integrated={!!appRoot} ondblclick={toggleFullScreen} onpointerdown={drag('move')}>
    <button type="button" class="window-menu" class:hint aria-label="{title}: window menu" aria-haspopup="menu" tabindex="0"
      aria-expanded={menuOpen ? 'true' : 'false'} bind:this={menuButton}
      onclick={(event) => { event.stopPropagation(); openMenu(win.id, event.currentTarget); }}>
      <Icon f7="ellipsis" size={20} aria-hidden="true" />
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
  /* One solid 52-pixel bar, part of the window in the app's white with no line between them, holding the glass menu
     button at its leading edge. Apps own their titles, so the bar adds none; all of it is the drag handle. */
  .grabber {
    flex: none; box-sizing: border-box; height: 52px; display: flex; align-items: center; gap: 8px; padding: 0 4px;
    cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none; background: #fff;
    color: var(--f7-text-color);
  }
  /* Proposal (not approved): a 44-pixel glass circle in Framework7's iOS glass material, the shell's only glass on
     a window. Reduce Transparency and Increase Contrast keep it opaque. */
  .window-menu {
    all: unset; flex: none; box-sizing: border-box; cursor: pointer; display: grid; place-items: center;
    width: 44px; height: 44px; border-radius: 22px; line-height: 1; color: currentColor;
    background: var(--f7-glass-bg-color); box-shadow: var(--f7-glass-shadow);
    backdrop-filter: saturate(180%) blur(16px);
    /* A window dragged partly past the stage's left edge keeps its button in view (--reach is the hidden width). */
    margin-left: min(var(--reach, 0px), calc(100% - 52px));
  }
  .window-menu:focus-visible { outline: 2px solid var(--f7-theme-color); outline-offset: 0; }
  .window-menu :global(.icon) { display: block; }
  @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
    .window-menu {
      background: #e5e5ea; box-shadow: inset 0 0 0 1px rgb(128 128 128 / 0.6);
      backdrop-filter: none;
    }
  }
  @media (prefers-reduced-transparency: reduce) and (prefers-color-scheme: dark), (prefers-contrast: more) and (prefers-color-scheme: dark) {
    .window-menu { background: #3a3a3c; }
  }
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

  /* A phone, upright or on its side: one app at a time, edge to edge like an iPhone app. Its bar reaches up under the
     status bar, the app runs to the bottom edge, and the window's frame takes the app's own surface (desktop.svelte.js). */
  @media (width < 700px), (height < 500px) and (pointer: coarse) {
    .window:not(.front) { display: none; }
    .window, .window.front { border-radius: 0; box-shadow: none; }
    .resize { display: none; }
    .grabber {
      box-sizing: border-box; justify-content: center; gap: 0; padding: var(--safe-top) 0 0; height: calc(44px + var(--safe-top));
    }
    .window-menu {
      display: grid; place-items: center; padding: 0; width: 56px; height: 44px; border-radius: 0; margin-left: 0;
      color: var(--app-ink, var(--f7-text-color)); touch-action: manipulation;
    }
    .window-menu, .window-menu:hover, .window-menu:focus-visible {
      background: transparent; box-shadow: none; backdrop-filter: none;
    }
    /* Installed iOS ignores taps on a fully transparent button. Fade only its glyph. */
    .window-menu :global(.icon) {
      pointer-events: none; opacity: 0; transition: opacity 320ms ease-out;
    }
    .window-menu:is(.hint, :focus-visible, :active, [aria-expanded="true"]) :global(.icon) {
      opacity: 0.68; transition-duration: 0ms;
    }
    .grabber.integrated { position: relative; z-index: 1; height: var(--safe-top); padding: 0; }
    /* The iframe owns its entire toolbar, including the trailing edge. */
    .integrated + iframe {
      width: calc(100% - var(--safe-left) - var(--safe-right));
      margin-inline: var(--safe-left) var(--safe-right);
    }
    /* The 88 × 44 target lies wholly below the top inset, over the app's bar. */
    .integrated .window-menu {
      position: absolute; top: 100%; left: 50%; transform: translateX(-50%); width: 88px;
    }
    /* Proposal (not approved): the dots sit on a 40 × 14 glass capsule at the top of the target, below the status
       area, which fades with them. Its tint is the app's own surface, so the app's ink reads on it. */
    .integrated .window-menu { align-items: start; }
    /* The 20-pixel glyph is centred on the capsule, which its ::after draws behind it. */
    .integrated .window-menu :global(.icon) { position: relative; isolation: isolate; margin-top: -3px; }
    .integrated .window-menu :global(.icon)::after {
      content: ""; position: absolute; inset: 3px -10px; z-index: -1; border-radius: 7px;
      background: color-mix(in srgb, var(--app-surface, var(--f7-page-bg-color, #fff)) 72%, transparent);
      box-shadow: inset 0 0 0 0.5px rgb(128 128 128 / 0.35); backdrop-filter: saturate(180%) blur(16px);
    }
    @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
      .integrated .window-menu :global(.icon)::after {
        background: var(--app-surface, var(--f7-page-bg-color, #fff)); box-shadow: inset 0 0 0 1px rgb(128 128 128 / 0.6);
        backdrop-filter: none;
      }
    }
    /* In landscape iOS takes taps at the very top of the display: centre the dots lower in the same toolbar. */
    @media (orientation: landscape) {
      .integrated .window-menu { height: 52px; align-items: center; }
      .integrated .window-menu :global(.icon) { margin-top: 0; }
      .integrated .window-menu :global(.icon) { transform: translateY(12px); }
    }
    @media (hover: hover) {
      .window-menu:hover :global(.icon) { opacity: 1; transition-duration: 0ms; }
    }
    @media (prefers-reduced-motion: reduce) {
      .window-menu :global(.icon) { transition: none; }
    }
    .window, .grabber, iframe { background: var(--app-surface, #fff); }
  }
  @media (width < 700px) and (prefers-color-scheme: dark), (height < 500px) and (pointer: coarse) and (prefers-color-scheme: dark) {
    .window, .grabber, iframe { background: var(--app-surface, #000); }
  }
</style>
