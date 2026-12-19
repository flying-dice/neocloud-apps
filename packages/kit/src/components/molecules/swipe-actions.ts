/**
 * NCSwipeActionsConfiguration / NCContextualAction (NCSwipeActionsConfiguration.h, NCContextualAction.h).
 * Lists ask for them through NCCollectionLayoutListConfiguration's leading / trailing swipe-actions providers.
 *
 *   config.trailingSwipeActionsConfigurationProvider = (indexPath) => {
 *     const remove = new NCContextualAction('destructive', 'Delete', (action, view, completion) => { store.delete(id); completion(true); });
 *     remove.image = 'trash';
 *     return new NCSwipeActionsConfiguration([remove]);
 *   };
 */
import type { NCImage } from '../../foundation/image.js';
import type { NCColor } from '../../foundation/color.js';

export type NCContextualActionStyle = 'normal' | 'destructive';

export type NCContextualActionHandler = (action: NCContextualAction, sourceView: HTMLElement, completion: (actionPerformed: boolean) => void) => void;

export class NCContextualAction {
  /** SF Symbol name; when set, the button shows the image (the title stays its accessibility label). */
  image: string | NCImage | null = null;
  /** Defaults: systemRed for .destructive, systemGray for .normal. */
  backgroundColor: string | NCColor | null = null;
  constructor(readonly style: NCContextualActionStyle, public title: string | null, readonly handler: NCContextualActionHandler) {}
}

export class NCSwipeActionsConfiguration {
  /** A full swipe performs the first action (outermost for trailing actions). */
  performsFirstActionWithFullSwipe = true;
  constructor(readonly actions: NCContextualAction[]) {}
}
