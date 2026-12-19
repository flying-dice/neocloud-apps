/**
 * NCListContentConfiguration (NCListContentConfiguration.h): the content of a list cell, header or footer.
 * A value type as in UIKit: assigning it to a cell or content view stores a copy, so mutate, then assign again.
 *
 *   const content = cell.defaultContentConfiguration();
 *   content.text = issue.title;
 *   content.secondaryTextProperties.color = 'secondaryLabel';
 *   cell.contentConfiguration = content;
 */
import type { NCImage, NCImageSymbolConfiguration } from '../../foundation/image.js';
import type { NSAttributedString } from '../../foundation/attributed-string.js';
import type { NCColor } from '../../foundation/color.js';
import type { NCFont } from '../../foundation/font.js';
import type { NSLineBreakMode } from '../../foundation/geometry.js';
import type { NCListContentConfigurationName, NCListContentTextTransform } from './list-content-view.js';

/** NCListContentConfiguration.TextProperties */
export interface NCListContentTextProperties {
  /** A text style ('body', 'title2', …) or 'system:<size>:<weight>'. */
  font: string | NCFont | null;
  color: string | NCColor | null;
  /** 0 = unlimited */
  numberOfLines: number | null;
  transform: NCListContentTextTransform | null;
  /** NCListContentConfiguration.TextProperties.alignment: natural (default), center or justified. */
  alignment: NCListContentTextAlignment | null;
  /** NCListContentConfiguration.TextProperties.lineBreakMode (byTruncatingTail by default; byTruncatingMiddle on one line keeps the end). */
  lineBreakMode: NSLineBreakMode | null;
}

/** NCListContentConfiguration.TextProperties.TextAlignment */
export type NCListContentTextAlignment = 'natural' | 'center' | 'justified';

/** NCListContentConfiguration.ImageProperties */
export interface NCListContentImageProperties {
  tintColor: string | NCColor | null;
  cornerRadius: number;
  /** maximumSize (square) */
  maximumSize: number | null;
  /** preferredSymbolConfiguration: applied to a symbol image over the cell's default (body text style, large scale). */
  preferredSymbolConfiguration: NCImageSymbolConfiguration | null;
  /** reservedLayoutSize.width */
  reservedLayoutWidth: number | null;
}

const textProps = (): NCListContentTextProperties => ({ font: null, color: null, numberOfLines: null, transform: null, alignment: null, lineBreakMode: null });

export class NCListContentConfiguration {
  text: string | null = null;
  secondaryText: string | null = null;
  /** attributedText: replaces `text` (runs with fonts, colours and image attachments). */
  attributedText: NSAttributedString | null = null;
  /** secondaryAttributedText: replaces `secondaryText`. */
  secondaryAttributedText: NSAttributedString | null = null;
  /** SF Symbol name or image URL. */
  /** An SF Symbol name, a URL, or a NCImage (e.g. drawn with NCGraphicsImageRenderer). */
  image: string | NCImage | null = null;
  textProperties: NCListContentTextProperties = textProps();
  secondaryTextProperties: NCListContentTextProperties = textProps();
  imageProperties: NCListContentImageProperties = { tintColor: null, cornerRadius: 0, maximumSize: null, reservedLayoutWidth: null, preferredSymbolConfiguration: null };
  imageToTextPadding: number | null = null;
  textToSecondaryTextHorizontalPadding: number | null = null;
  textToSecondaryTextVerticalPadding: number | null = null;
  prefersSideBySideTextAndSecondaryText: boolean | null = null;
  directionalLayoutMargins: { top: number; bottom: number } | null = null;

  constructor(readonly style: NCListContentConfigurationName = 'cell') {}

  static cell() { return new NCListContentConfiguration('cell'); }
  static subtitleCell() { return new NCListContentConfiguration('subtitleCell'); }
  static valueCell() { return new NCListContentConfiguration('valueCell'); }
  static sidebarCell() { return new NCListContentConfiguration('sidebarCell'); }
  static sidebarSubtitleCell() { return new NCListContentConfiguration('sidebarSubtitleCell'); }
  /** iOS 18 `.header()`: adapts to the list's appearance. */
  static header() { return new NCListContentConfiguration('header'); }
  static footer() { return new NCListContentConfiguration('footer'); }
  static plainHeader() { return new NCListContentConfiguration('plainHeader'); }
  static plainFooter() { return new NCListContentConfiguration('plainFooter'); }
  static groupedHeader() { return new NCListContentConfiguration('groupedHeader'); }
  static groupedFooter() { return new NCListContentConfiguration('groupedFooter'); }
  static prominentInsetGroupedHeader() { return new NCListContentConfiguration('prominentInsetGroupedHeader'); }
  static extraProminentInsetGroupedHeader() { return new NCListContentConfiguration('extraProminentInsetGroupedHeader'); }
  static sidebarHeader() { return new NCListContentConfiguration('sidebarHeader'); }

  copy(): NCListContentConfiguration {
    const c = new NCListContentConfiguration(this.style);
    c.text = this.text;
    c.secondaryText = this.secondaryText;
    c.attributedText = this.attributedText;
    c.secondaryAttributedText = this.secondaryAttributedText;
    c.image = this.image;
    c.textProperties = { ...this.textProperties };
    c.secondaryTextProperties = { ...this.secondaryTextProperties };
    c.imageProperties = { ...this.imageProperties };
    c.imageToTextPadding = this.imageToTextPadding;
    c.textToSecondaryTextHorizontalPadding = this.textToSecondaryTextHorizontalPadding;
    c.textToSecondaryTextVerticalPadding = this.textToSecondaryTextVerticalPadding;
    c.prefersSideBySideTextAndSecondaryText = this.prefersSideBySideTextAndSecondaryText;
    c.directionalLayoutMargins = this.directionalLayoutMargins ? { ...this.directionalLayoutMargins } : null;
    return c;
  }
}
