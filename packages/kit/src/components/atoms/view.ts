/**
 * <nc-view> — a plain NCView container (`new NCView()`, as NCView() in UIKit). Useful as a trait boundary:
 *   <nc-view override-user-interface-style="dark" .traitOverrides=${{ userInterfaceIdiom: 'phone' }}>
 */
import { NCView } from '../../foundation/view.js';

/** The plain view element: NCView itself is registered as <nc-view> (foundation/view.ts). */
export const NCViewElement = NCView;
export type NCViewElement = NCView;
declare global { interface HTMLElementTagNameMap { 'nc-view': NCView } }
