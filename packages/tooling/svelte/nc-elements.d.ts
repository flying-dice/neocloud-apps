// The nc-* custom elements (@neocloud/kit's, and @neocloud/shell's) that the Svelte apps write straight into their
// markup, typed for svelte-check through svelte/elements' SvelteHTMLElements. Only the attributes and events the apps
// use are here: add an element or attribute (the shell's nc-app, nc-screen, nc-row …) when an app's markup starts
// using it under `bun run check`. Without an entry, Svelte types an unknown element's
// attributes as `any`. Attribute names and values are the kit's (`static properties` in packages/kit/src). Included by
// tsconfig.svelte.json.
import type { HTMLAttributes } from 'svelte/elements';

/** NCView's own tint, inherited by its subviews: a system colour name (systemBlue, label, secondaryLabel, tintColor…)
 *  or a CSS colour. */
interface NCViewAttributes extends HTMLAttributes<HTMLElement> {
  'tint-color'?: string | null;
}

declare module 'svelte/elements' {
  export interface SvelteHTMLElements {
    /** NCWindow: the app's root, with the device idiom it lays out for (NCUserInterfaceIdiom). */
    'nc-window': NCViewAttributes & {
      'user-interface-idiom'?: 'unspecified' | 'phone' | 'pad' | 'tv' | 'carPlay' | 'mac' | 'vision' | null;
    };
    /** NCImageView: an SF Symbol by name, at a point size and weight. */
    'nc-image-view': NCViewAttributes & {
      image?: string | null;
      'point-size'?: number | string | null;
      'symbol-weight'?: 'ultraLight' | 'thin' | 'light' | 'regular' | 'medium' | 'semibold' | 'bold' | 'heavy' | 'black' | null;
    };
    /** NCButton: its title, configuration size and corner style, and NCControl's primaryActionTriggered event (a
     *  bubbling CustomEvent). */
    'nc-button': NCViewAttributes & {
      title?: string | null;
      'button-size'?: 'mini' | 'small' | 'medium' | 'large' | null;
      'corner-style'?: 'fixed' | 'dynamic' | 'small' | 'medium' | 'large' | 'capsule' | null;
      onprimaryActionTriggered?: (event: CustomEvent) => void;
    };
    /** NCActivityIndicatorView: the spinner. */
    'nc-activity-indicator-view': NCViewAttributes & {
      animating?: boolean | null;
      'indicator-style'?: 'medium' | 'large' | null;
    };
  }
}
