/**
 * <nc-table-view-controller> — NCTableViewController: a view controller whose view is a NCTableView.
 * <nc-collection-view-controller> — NCCollectionViewController: the same for a NCCollectionView.
 *
 *   class ProjectsController extends NCTableViewController { … }   // or configure the instance:
 *   const vc = new NCTableViewController({ style: 'insetGrouped' });
 *   vc.tableView.dataSource = …; vc.tableView.delegate = …;
 *
 * The table / collection view is created in viewDidLoad (UIKit's loadView) and fills the controller; it scrolls in the
 * controller's scroller so the navigation bar's large title and scroll-edge appearance follow it. The table
 * controller deselects the selected row each time it appears (clearsSelectionOnViewWillAppear, default true).
 */
import { define } from '../../foundation/view.js';
import { NCViewController } from './view-controller.js';
import { NCTableView, type NCTableViewStyle } from '../organisms/table-view.js';
import { NCCollectionView, type NCCollectionViewCompositionalLayout } from '../organisms/collection-view.js';

export class NCTableViewController extends NCViewController {
  /** NCTableViewController.tableView */
  tableView: NCTableView;
  /** NCTableViewController.clearsSelectionOnViewWillAppear (default true) */
  clearsSelectionOnViewWillAppear = true;

  constructor(init: { style?: NCTableViewStyle } = {}) {
    super();
    this.tableView = new NCTableView({ style: init.style ?? 'plain' });
    this.tableView.scrolls = false;
  }

  override viewDidLoad(): void {
    super.viewDidLoad();
    if (this.viewBackgroundColor === null) this.viewBackgroundColor = this.tableView.tableStyle === 'plain' ? 'systemBackground' : 'systemGroupedBackground';
    if (!this.tableView.isConnected) this.append(this.tableView);
  }

  override viewWillAppear(animated: boolean): void {
    super.viewWillAppear(animated);
    const selected = this.tableView.indexPathForSelectedRow;
    if (this.clearsSelectionOnViewWillAppear && selected) this.tableView.deselectRow(selected, { animated });
  }
}
define('nc-table-view-controller', NCTableViewController);

export class NCCollectionViewController extends NCViewController {
  /** NCCollectionViewController.collectionView */
  collectionView: NCCollectionView;
  /** NCCollectionViewController.clearsSelectionOnViewWillAppear (default true) */
  clearsSelectionOnViewWillAppear = true;

  /** init(collectionViewLayout:) */
  constructor(init: { collectionViewLayout?: NCCollectionViewCompositionalLayout | null } = {}) {
    super();
    this.collectionView = new NCCollectionView({ collectionViewLayout: init.collectionViewLayout ?? null });
    this.collectionView.scrolls = false;
  }
  /** NCCollectionViewController.collectionViewLayout */
  get collectionViewLayout(): NCCollectionViewCompositionalLayout | null { return this.collectionView.collectionViewLayout; }

  override viewDidLoad(): void {
    super.viewDidLoad();
    const appearance = this.collectionView.listAppearance;
    if (this.viewBackgroundColor === null) this.viewBackgroundColor = appearance === 'plain' ? 'systemBackground' : 'systemGroupedBackground';
    if (!this.collectionView.isConnected) this.append(this.collectionView);
  }

  override viewWillAppear(animated: boolean): void {
    super.viewWillAppear(animated);
    if (this.clearsSelectionOnViewWillAppear) for (const ip of this.collectionView.indexPathsForSelectedItems) this.collectionView.deselectItem(ip, { animated });
  }
}
define('nc-collection-view-controller', NCCollectionViewController);
