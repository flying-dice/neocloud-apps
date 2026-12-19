/**
 * NCContentUnavailableConfiguration (NCContentUnavailableConfiguration.h): an empty state, shown by setting a view
 * controller's contentUnavailableConfiguration (nil hides it).
 *
 *   const config = NCContentUnavailableConfiguration.empty();
 *   config.image = 'tray';
 *   config.text = 'No Issues';
 *   config.button.title = 'New Issue';
 *   config.buttonProperties.primaryAction = new NCMenuAction({ title: 'New Issue', handler: () => this.newIssue() });
 *   this.contentUnavailableConfiguration = config;
 */
import type { NCMenuAction } from '../../foundation/menu.js';
import type { NCFont } from '../../foundation/font.js';
import type { NCColor } from '../../foundation/color.js';
import type { NCButtonConfigurationStyle } from '../atoms/button.js';

export type NCContentUnavailableButtonStyle = 'plain' | 'filled' | 'tinted' | 'gray';

/** NCContentUnavailableConfiguration.TextProperties (null keeps the system's font or colour). */
export interface NCContentUnavailableTextProperties { font: string | NCFont | null; color: string | NCColor | null }

export class NCContentUnavailableConfiguration {
  image: string | null = null;
  text: string | null = null;
  secondaryText: string | null = null;
  /** NCContentUnavailableConfiguration.textProperties: the title's font and colour (title2 emphasized, label by default). */
  textProperties: NCContentUnavailableTextProperties = { font: null, color: null };
  /** secondaryTextProperties: the secondary text's font and colour (subheadline, secondary label by default). */
  secondaryTextProperties: NCContentUnavailableTextProperties = { font: null, color: null };
  /** button: a NCButton.Configuration (e.g. `NCButton.Configuration.filled()` with a title); set a title to show it. */
  button: { title: string | null; style: NCContentUnavailableButtonStyle | NCButtonConfigurationStyle } = { title: null, style: 'filled' };
  buttonProperties: { primaryAction: NCMenuAction | null } = { primaryAction: null };
  /** Which system configuration this started from (loading shows a spinner). */
  readonly kind: 'empty' | 'loading' | 'search';
  constructor(kind: 'empty' | 'loading' | 'search' = 'empty') { this.kind = kind; }

  static empty() { return new NCContentUnavailableConfiguration(); }

  /** NCContentUnavailableConfiguration.loading(): a spinner with "Loading…". */
  static loading() {
    const c = new NCContentUnavailableConfiguration('loading');
    c.text = 'Loading…';
    return c;
  }

  /** NCContentUnavailableConfiguration.search(): the system "No Results" state. */
  static search() {
    const c = new NCContentUnavailableConfiguration('search');
    c.image = 'magnifyingglass';
    c.text = 'No Results';
    c.secondaryText = 'Check the spelling or try a new search.';
    return c;
  }
}
