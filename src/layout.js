// Where windows go on the stage. Pure geometry: stage sizes in, boxes out.

/** The halves and quarters a window can take: from its menu or by snapping. */
const SPLITS = ['left', 'right', 'top-left', 'bottom-left', 'top-right', 'bottom-right'];
export const isSplit = (mode) => SPLITS.includes(mode);

/**
 * Where a snapped window goes: full screen, a half, or a quarter of the stage, with room at the bottom for the Home bar.
 * `null` for a floating window.
 */
export function snapBox(mode, W, H) {
  const gap = 10, top = gap, homeBand = 36, h = H - top - homeBand, halfW = W / 2 - gap * 1.5, halfH = h / 2 - gap / 2;
  const right = W / 2 + gap / 2, lower = top + halfH + gap;
  switch (mode) {
    case 'fullscreen': return { x: gap, y: top, w: W - 2 * gap, h };
    case 'left': return { x: gap, y: top, w: halfW, h };
    case 'right': return { x: right, y: top, w: halfW, h };
    case 'top-left': return { x: gap, y: top, w: halfW, h: halfH };
    case 'bottom-left': return { x: gap, y: lower, w: halfW, h: halfH };
    case 'top-right': return { x: right, y: top, w: halfW, h: halfH };
    case 'bottom-right': return { x: right, y: lower, w: halfW, h: halfH };
    default: return null;
  }
}

/**
 * The snap zone under the pointer while a window is dragged (stage coordinates): the top edge is full screen, the left
 * and right edges a half, and the corners (the ends of each edge) a quarter.
 */
export function zoneAt(x, y, W, H) {
  const edge = 24, corner = Math.min(140, H / 4, W / 4);
  const nearLeft = x <= edge, nearRight = x >= W - edge, nearTop = y <= edge, nearBottom = y >= H - edge;
  if (nearLeft || nearRight) {
    const side = nearLeft ? 'left' : 'right';
    if (y < corner) return `top-${side}`;
    if (y > H - corner) return `bottom-${side}`;
    return side;
  }
  if (nearTop) return x < corner ? 'top-left' : x > W - corner ? 'top-right' : 'fullscreen';
  if (nearBottom && (x < corner || x > W - corner)) return x < corner ? 'bottom-left' : 'bottom-right';
  return null;
}

/** Keep a floating window's frame reachable: at least 320 × 240, its bar on the stage and 120 px of it in view. */
export function clampFloat({ x, y, w, h }, W, H) {
  const width = Math.min(Math.max(320, w), W);
  const height = Math.min(Math.max(240, h), H);
  return {
    x: Math.min(Math.max(-width + 120, x), W - 120),
    y: Math.min(Math.max(0, y), H - 40),
    w: width,
    h: height,
  };
}

/** A new window's frame: centred, each further window stepped down and right of the last. */
export function cascade(count, W, H) {
  const margin = 10;
  const w = Math.min(900, W - 80), h = Math.min(640, H - 60);
  return {
    w, h,
    x: Math.min(W - w - margin, Math.max(margin, (W - w) / 2 + count * 28 - 40)),
    y: Math.min(H - h - margin, Math.max(margin, (H - h) / 2 + count * 24 - 20)),
  };
}

/** Where a window is drawn: edge to edge on a phone, its snapped box, or its clamped floating frame. */
export function frameOf(win, W, H, isPhone) {
  if (isPhone) return { x: 0, y: 0, w: W, h: H };
  return snapBox(win.mode, W, H) ?? clampFloat(win, W, H);
}

/** Refit on a stage change only. A deliberate drag can still leave part of a window offstage. */
export function fitFloat(win, W, H) {
  const box = clampFloat(win, W, H);
  box.x = Math.max(0, Math.min(box.x, W - box.w));
  box.y = Math.min(box.y, H - box.h);
  return box;
}
