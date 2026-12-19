/**
 * The idiom a window should use on this device: 'phone' on a phone-sized screen (its shorter side under 600 pt),
 * otherwise 'pad'. A phone then gets the phone's metrics (bar heights, list margins, title sizes), as an iPhone app
 * does, while an iPad, a Mac or the launcher's windows keep the pad's.
 */
export const deviceIdiom = () => (typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 600 ? 'phone' : 'pad');
