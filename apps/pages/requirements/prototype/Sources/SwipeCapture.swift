// `-swipe <id> <leading|trailing>`: opens a site row's swipe actions in the list, where a finger that stops short of a
// full swipe leaves them, so the design of the swipe can be captured on the simulator. XCUITest's swipe on a row is read
// as a tap as often as not (measured on iOS 18.6: a swipe right on Photos opened its Turn On, the same on Blog opened
// Blog, and a swipe left on Blog opened Blog), and iOS has no public call that opens a row's actions, so this asks the
// list's own swipe machinery, the one a finger drives, through UIKit's private `_UICollectionViewLayoutSwipeActionsModule`
// (found on iOS 18.6). Prototype only: the web build opens its swipe actions by a drag, as the shell's list does.
import UIKit

enum SwipeCapture {
    /// Opens the actions on one side of the row at `item` in the sites' section (the list's second, after the status) of
    /// the list showing `count` sites. Retries while the list is still being laid out.
    static func open(item: Int, count: Int, leading: Bool, attempt: Int = 0) {
        guard let list = sitesList(count: count), let module = swipeModule(of: list),
              let controller = module.value(forKey: "swipeActionController") as? NSObject else {
            if attempt < 30 { DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { open(item: item, count: count, leading: leading, attempt: attempt + 1) } }
            else { print("SwipeCapture: no list of \(count) sites, or it has no swipe actions") }
            return
        }
        let path = IndexPath(item: item, section: 1) as NSIndexPath
        // The direction the controller uses for the leading (or trailing) edge, as it reports it.
        let edge = NSSelectorFromString("_swipeDirectionForLeadingEdge:")
        let swipe = NSSelectorFromString("swipeItemAtIndexPath:direction:animated:completion:")
        guard controller.responds(to: edge), module.responds(to: swipe) else { print("SwipeCapture: this iOS opens rows another way"); return }
        typealias Edge = @convention(c) (NSObject, Selector, Bool) -> UInt
        typealias Swipe = @convention(c) (NSObject, Selector, NSIndexPath, UInt, Bool, AnyObject?) -> Void
        let direction = unsafeBitCast(controller.method(for: edge), to: Edge.self)(controller, edge, leading)
        unsafeBitCast(module.method(for: swipe), to: Swipe.self)(module, swipe, path, direction, true, nil)
    }

    private static func swipeModule(of list: UICollectionView) -> NSObject? {
        guard let ivar = class_getInstanceVariable(UICollectionViewLayout.self, "_swipeActionsModule") else { return nil }
        return object_getIvar(list.collectionViewLayout, ivar) as? NSObject
    }

    /// The window's list of sites: the collection view whose second section holds `count` rows.
    private static func sitesList(count: Int) -> UICollectionView? {
        let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
        return windows.lazy.compactMap { find(in: $0, count: count) }.first
    }

    private static func find(in view: UIView, count: Int) -> UICollectionView? {
        if let list = view as? UICollectionView, list.window != nil, list.numberOfSections == 2, list.numberOfItems(inSection: 1) == count {
            return list
        }
        for sub in view.subviews { if let found = find(in: sub, count: count) { return found } }
        return nil
    }
}
