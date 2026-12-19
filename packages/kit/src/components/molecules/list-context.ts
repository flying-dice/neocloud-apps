/** Context shared by NCCollectionView (list layout) → sections → cells. */
import { createContext } from '@lit/context';

/** NCCollectionLayoutListConfiguration.Appearance */
export type NCCollectionLayoutListAppearance = 'plain' | 'grouped' | 'insetGrouped' | 'sidebar' | 'sidebarPlain';

export interface ListEnvironment {
  appearance: NCCollectionLayoutListAppearance;
  showsSeparators: boolean;
  isEditing: boolean;
}

export const listContext = createContext<ListEnvironment>(Symbol('nc-list-environment'));

export const defaultListEnvironment: ListEnvironment = { appearance: 'insetGrouped', showsSeparators: true, isEditing: false };

/** Cell background per appearance (NCBackgroundConfiguration.listCell() resolution). */
export function cellBackgroundColor(a: NCCollectionLayoutListAppearance): string {
  switch (a) {
    case 'plain': return 'var(--nc-color-system-background)';
    case 'grouped': case 'insetGrouped': return 'var(--nc-color-secondary-system-grouped-background)';
    case 'sidebar': case 'sidebarPlain': return 'transparent';
  }
}

/** Collection view background per appearance. */
export function listBackgroundColor(a: NCCollectionLayoutListAppearance): string {
  switch (a) {
    case 'plain': return 'var(--nc-color-system-background)';
    case 'grouped': case 'insetGrouped': return 'var(--nc-color-system-grouped-background)';
    case 'sidebar': return 'var(--nc-color-secondary-system-background)';
    case 'sidebarPlain': return 'var(--nc-color-system-background)';
  }
}
