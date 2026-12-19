/**
 * @neocloud/shell: the NeoCloud app shell, as custom elements any framework renders (Svelte, React, Vue or none).
 * Opinionated, as Framework7 is: one way to lay out an app, in the house look, on @neocloud/kit's UIKit elements.
 *
 *   <nc-app>                                  the window (fills the page; status bar, keyboard, safe areas)
 *     <nc-stack>                              a navigation stack: add a screen to push it, take it away to pop
 *       <nc-screen title="Mailboxes">         a screen: its bar, its grey or white ground, its content
 *         <nc-bar-item system-item="edit">    a bar button; with <nc-action>s inside, a pull-down menu
 *         <nc-search placeholder="Search">    the screen's search field
 *         <nc-list>                           rows in sections: nc-section > nc-row | nc-message-row
 *         <nc-content>                        a page of text
 *
 * Importing it registers the elements (and the kit's). Events: nc-stack `pop`, nc-row and nc-message-row `select`,
 * nc-row `change`, nc-action `select`, nc-search `search`; nc-bar-item `click`.
 */
import '@neocloud/kit';
export { NCApp, NCStack } from './app.js';
export { NCScreen, NCBarItem, NCAction, NCSearch } from './screen.js';
export { NCList, NCSection, NCSectionIndex, NCRow, NCMessageRow, NCContent } from './list.js';
