import { MediaQuery } from 'svelte/reactivity';

/** The width from which the list and the selected item share the window. Framework7's View takes the same number as its
 *  masterDetailBreakpoint. Change it here only. src/ios.css's compact bar and row metrics also switch at 700 pixels,
 *  but they belong to the frame every NeoCloud app shares, so they stay put when this changes. */
export const SPLIT = 700;

/** Whether the list and the item sit side by side (tablets, desktops and phones on their side). */
export const split = new MediaQuery(`(width >= ${SPLIT}px)`);
