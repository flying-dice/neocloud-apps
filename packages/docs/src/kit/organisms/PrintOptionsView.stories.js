import { html } from 'lit';
import { screen, screenStory, screenGlobals, appearanceOf } from '../../frames.js';

/**
 * `<ui-print-options-view>`: the Options sheet UIPrintInteractionController shows before printing: Cancel, Print,
 * the printer, copies, paper size, orientation, scaling and layout. It is the sheet the person sees; Print then opens
 * the browser's own print dialog, which does the printing.
 *
 * An app doesn't build it. To print, give `UIPrintInteractionController.shared` (from `@neocloud/uikit`) what to
 * print and present it: it shows this view in a large `<ui-sheet>`, and prints when the person taps Print.
 *
 * ```js
 * const print = UIPrintInteractionController.shared;
 * print.printInfo = { ...print.printInfo, jobName: 'Restarting web-01' };
 * print.printingItem = noteElement;          // an element, an HTML string or a Blob
 * print.present(true, (controller, completed) => {});
 * ```
 *
 * Build it yourself only to show the same options in another place, in a sheet as here.
 *
 * | Attribute | |
 * | --- | --- |
 * | `printer` | the printer's name ("No Printer Selected" by default) |
 * | `copies` | the number of copies (1) |
 * | `paper-size` | the paper (A4) |
 * | `orientation` | `portrait` (the default) or `landscape` |
 * | `scale` | the scaling, in per cent (100) |
 * | `layout` | the layout line ("1 page per sheet") |
 *
 * Property: `canPrint`, true to enable Print (it is grey until a printer is chosen).
 * Events (on the element): `cancel` when the person taps Cancel, `print` when they tap Print.
 */
export default {
  title: 'UI Kit/Organisms/PrintOptionsView',
  tags: ['autodocs'],
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="Runbook" ground="plain">
        <nc-bar-item system-item="action"></nc-bar-item>
        <nc-content>
          <h1>Restarting web-01</h1>
          <p>Drain the server from the load balancer, wait for open requests to finish, then restart the container.</p>
        </nc-content>
      </nc-screen>
    </nc-stack>
    <ui-sheet detents="large" presented>
      <ui-print-options-view style="height:100%" printer=${args.printer} copies=${args.copies} paper-size=${args.paperSize}
        orientation=${args.orientation} .canPrint=${args.canPrint}></ui-print-options-view>
    </ui-sheet>`, { appearance: appearanceOf(context) }),
  args: { printer: 'Browser Print Dialog', copies: 1, paperSize: 'A4', orientation: 'portrait', canPrint: true },
  argTypes: { orientation: { control: 'inline-radio', options: ['portrait', 'landscape'] } },
};

// A screen's parameters go on each story: the docs page's description replaces the meta's own parameters.
const onScreen = { parameters: screenStory, globals: screenGlobals };

/** As UIPrintInteractionController presents it: the browser's print dialog as the printer, Print enabled. */
export const Default = { ...onScreen };

/** Two copies in landscape. */
export const Landscape = { ...onScreen, args: { copies: 2, orientation: 'landscape' } };

/** No printer chosen yet: Print is grey. */
export const NoPrinter = { ...onScreen, args: { printer: 'No Printer Selected', canPrint: false } };
