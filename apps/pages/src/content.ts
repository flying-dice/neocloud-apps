// A row's content as the prototype draws a site or the server's state, given to the shell's row as the kit's content
// configuration (UIKit's UIListContentConfiguration): a 29 pt picture 12 pt before the text, the title in body over a
// line in subheadline, 2 pt apart. The shell's `nc-row` attributes give UIKit's own subtitle cell (a caption line, a 44
// pt row); the prototype's rows are SwiftUI's (body over subheadline, 64 pt), so Pages configures them (README).
import { NCImageSymbolConfiguration, NCListContentConfiguration } from '@neocloud/kit';
import { iconTile } from '@neocloud/kit/patterns/icon-tile.js';

/** A clear 29 pt picture: the place a spinner stands in while the row's change is being made (Spinner.svelte). */
export const CLEAR_TILE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="29" height="29" viewBox="0 0 29 29"/>');

export interface Lines {
  title: string;
  subtitle?: string | null;
  /** A white-on-colour tile (Settings' icon). */
  tile?: { symbol: string; color: string } | null;
  /** A symbol in a colour (the server's state). */
  symbol?: { name: string; tint: string } | null;
  /** The picture's place is kept clear for a spinner. */
  busy?: boolean;
  disabled?: boolean;
  /** Every line shown in full (the server's state); otherwise one line each, cut short. */
  wrap?: boolean;
  /** Measured on the prototype: 12 pt above and below a site's two lines (64 pt), 13 for the server's state (66 pt);
   *  a title alone, 44 pt. */
  margin?: number;
}

export function lines({ title, subtitle = null, tile = null, symbol = null, busy = false, disabled = false, wrap = false, margin }: Lines): NCListContentConfiguration {
  const content = subtitle ? NCListContentConfiguration.subtitleCell() : NCListContentConfiguration.cell();
  content.text = title;
  content.secondaryText = subtitle;
  content.textProperties.font = 'body';
  content.textProperties.color = disabled ? 'tertiaryLabel' : 'label';
  content.textProperties.numberOfLines = wrap ? 0 : 1;
  content.secondaryTextProperties.font = 'subheadline';
  content.secondaryTextProperties.color = 'secondaryLabel';
  content.secondaryTextProperties.numberOfLines = wrap ? 0 : 1;
  content.image = busy ? CLEAR_TILE : tile ? iconTile(tile.symbol, tile.color, 29) : symbol?.name ?? null;
  content.imageProperties.reservedLayoutWidth = 29;
  content.imageProperties.maximumSize = 29;
  if (symbol && !busy) {
    content.imageProperties.tintColor = symbol.tint;
    content.imageProperties.preferredSymbolConfiguration = NCImageSymbolConfiguration.withPointSize(20);
  }
  content.imageToTextPadding = 12;
  content.textToSecondaryTextVerticalPadding = 2;
  // A title alone stays in the 44 pt row, the 29 pt picture 7.5 pt from its edges, as Settings' rows.
  content.directionalLayoutMargins = subtitle ? { top: margin ?? 12, bottom: margin ?? 12 } : { top: 7.5, bottom: 7.5 };
  return content;
}

/** Gives a row its content: `{@attach configure(() => lines({ … }))}`, again whenever what it reads changes. */
export const configure = (make: () => NCListContentConfiguration) => (row: HTMLElement & { contentConfiguration?: NCListContentConfiguration | null }) => {
  row.contentConfiguration = make();
};
