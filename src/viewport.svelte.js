import { MediaQuery } from 'svelte/reactivity';

/**
 * A phone: one app at a time, edge to edge, Home in its window menu. Narrow screens, and touch screens too short for
 * windows (a phone in landscape). Tablets and desktops keep windows. The stylesheets and index.html repeat this query.
 */
const PHONE = '(width < 700px), (height < 500px) and (pointer: coarse)';

export const phone = new MediaQuery(PHONE, false);
