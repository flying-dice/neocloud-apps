import { presentMenu } from '@neocloud/uikit';
import { notesApp, notes, stateAfter } from './notes-app.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * Secondary actions go in a ⋯ menu in the bar (`<nc-bar-item image="ellipsis.circle">` with `<nc-action>`s), left of the
 * screen's primary action. Choices that change the view (sort, filter) are a submenu with the current one checked;
 * actions on the thing itself (pin, delete) are actions, with destructive ones in their own group at the end, in red.
 */
export default {
  title: 'Patterns/Menus',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

/** Opens the ⋯ menu of the screen on top, as a tap does. */
const openMenu = async ({ canvasElement }) => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const screens = [...canvasElement.querySelectorAll('nc-screen[data-visible]')];
  const item = screens.at(-1)?.querySelector('nc-bar-item[aria-label=More]');
  if (item?.menu) presentMenu(item.menu, item);
};

export const SortMenu = { render: (args, context) => screen(notesApp(stateAfter([notes.openFolder, 'work'])), { appearance: appearanceOf(context) }), play: openMenu };
export const ItemMenu = { render: (args, context) => screen(notesApp(stateAfter([notes.openFolder, 'work'], [notes.open, 5])), { appearance: appearanceOf(context) }), play: openMenu };
