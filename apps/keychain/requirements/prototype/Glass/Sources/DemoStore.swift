import SwiftUI

/// Invented metadata only. There is no password field, value or input anywhere in the study.
struct Item: Identifiable, Hashable {
    let id: UUID
    var service: String
    var account: String
    init(_ service: String, _ account: String) { id = UUID(); self.service = service; self.account = account }
    var label: String { "\(service), \(account)" }
    func same(_ s: String, _ a: String) -> Bool {
        service.caseInsensitiveCompare(s) == .orderedSame && account == a
    }
}

enum Filter: Hashable { case all; case account(String) }
enum Pending: Equatable { case show, copy, delete }

@MainActor @Observable
final class DemoStore {
    private(set) var items: [Item]
    var filter: Filter = .all {
        didSet { guard filter != oldValue else { return }; libraryOpen = false; dropHiddenSelection(); clearTransient() }
    }
    var selection: Item.ID? {
        didSet { guard selection != oldValue else { return }; if selection != nil { libraryOpen = false }; clearTransient() }
    }
    var search = "" {
        didSet { guard search != oldValue else { return }; dropHiddenSelection(); clearTransient() }
    }
    /// Library pushed over the list (compact and two-pane widths).
    var libraryOpen = false { didSet { if libraryOpen != oldValue { clearTransient() } } }

    // Transient, per-item state. Cleared on Hide, selection, filter, search, back, sheets and interruption.
    private(set) var shown = false
    private(set) var copied = false
    private(set) var pending: Pending?
    /// The item the open delete alert names; dismissed whenever anything moves on.
    var deleteTarget: Item.ID?
    private(set) var refreshing = false

    let delay: Double
    private var token = 0
    private var removeOnRefresh: Item.ID?

    init(launch: Launch, empty: Bool) {
        delay = launch.delay
        guard !empty else { items = []; return }
        let first = Item("github.com", "octo-studio1")
        items = [
            first, Item("github.com", "octo-studio7"), Item("github.com", "octo-studiol"),
            Item("github.com", "octo-studio10"), Item("mail.example", "octo-studio1"),
            Item("nas.home", "admin"), Item("router.local", "admin"), Item("vpn.example", "octo-studio7")
        ]
        if launch.selected { selection = first.id }
        if launch.removeOnRefresh { removeOnRefresh = first.id }
    }

    // MARK: Derived

    var accounts: [String] {
        Array(Set(items.map(\.account))).sorted { $0.localizedStandardCompare($1) == .orderedAscending }
    }
    func count(_ account: String) -> Int { items.filter { $0.account == account }.count }

    private var query: String { search.trimmingCharacters(in: .whitespacesAndNewlines) }

    /// Story 003: trimmed, case- and diacritic-insensitive match on service or account, within the filter.
    var visible: [Item] {
        let q = query
        return items.filter { i in
            if case .account(let a) = filter, i.account != a { return false }
            guard !q.isEmpty else { return true }
            return i.service.range(of: q, options: [.caseInsensitive, .diacriticInsensitive]) != nil
                || i.account.range(of: q, options: [.caseInsensitive, .diacriticInsensitive]) != nil
        }
        .sorted {
            let s = $0.service.localizedStandardCompare($1.service)
            return s == .orderedSame ? $0.account.localizedStandardCompare($1.account) == .orderedAscending : s == .orderedAscending
        }
    }

    var filterTitle: String { if case .account(let a) = filter { return a }; return "All Items" }
    var selected: Item? { items.first { $0.id == selection } }
    var deleteItem: Item? { items.first { $0.id == deleteTarget } }

    /// Length of the prefix shared with the most similar sibling, so only the differing tail is stressed.
    func sharedPrefix(_ account: String) -> Int {
        accounts.filter { $0 != account }.map { zip($0, account).prefix { $0 == $1 }.count }.max() ?? 0
    }

    // MARK: Transient state

    func clearTransient() { token += 1; shown = false; copied = false; pending = nil; deleteTarget = nil }

    /// Scene inactive: forget reveal/copy, drop pending replies and dismiss alerts.
    func interrupt() { clearTransient() }

    private func dropHiddenSelection() {
        if let s = selection, !visible.contains(where: { $0.id == s }) { selection = nil }
    }

    /// A fixture round trip. The reply is discarded if anything moved on in the meantime.
    private func roundTrip(_ p: Pending, target: Item.ID, then apply: @escaping () -> Void) {
        guard pending == nil, selection == target else { return }
        pending = p
        let t = token
        Task { [self] in
            try? await Task.sleep(for: .seconds(delay))
            guard t == token, selection == target, items.contains(where: { $0.id == target }) else { return }
            pending = nil
            apply()
        }
    }

    // MARK: Actions

    /// Every action takes the item its control was drawn for; a tap left over from another item does nothing.
    func toggleShow(_ target: Item.ID) {
        guard selection == target else { return }
        if shown {
            // Hide always wins, even over a pending copy; clearTransient drops that reply.
            clearTransient()
            announce("Password hidden")
            return
        }
        guard pending == nil else { return }
        roundTrip(.show, target: target) { [self] in
            shown = true
            announce("Shown, simulated. No value exists in this study.")
        }
    }

    /// Story 005: Copy exists only while the password is shown.
    func copy(_ target: Item.ID) {
        guard shown, !copied, selection == target else { return }
        roundTrip(.copy, target: target) { [self] in
            copied = true
            announce("Copy simulated. Clipboard unchanged.")
        }
    }

    func askDelete(_ target: Item.ID) {
        guard pending == nil, deleteTarget == nil, selection == target else { return }
        shown = false; copied = false
        deleteTarget = target
    }

    /// `id` is the target captured when the alert was presented; it must still be both the open
    /// delete target and the selection, so a late callback from an earlier alert does nothing.
    func confirmDelete(_ id: Item.ID) {
        guard deleteTarget == id, selection == id else { return }
        deleteTarget = nil
        roundTrip(.delete, target: id) { [self] in
            let name = items.first { $0.id == id }?.label ?? ""
            remove(id)
            announce("Deleted \(name)")
        }
    }

    private func remove(_ id: Item.ID) {
        items.removeAll { $0.id == id }
        if selection == id { selection = nil }
        if deleteTarget == id { deleteTarget = nil }
        if case .account(let a) = filter, !items.contains(where: { $0.account == a }) { filter = .all }
    }

    func exists(_ s: String, _ a: String) -> Bool { items.contains { $0.same(s, a) } }

    /// Refuses a pair the keychain already has (decision 002).
    @discardableResult
    func add(_ service: String, _ account: String) -> Bool {
        guard !exists(service, account) else { announce("\(service), \(account) is already kept"); return false }
        let item = Item(service, account)
        items.append(item)
        search = ""; filter = .all; selection = item.id
        announce("Added \(item.label)")
        return true
    }

    /// Delayed refresh. Selection survives by identity whichever order the user and the reply arrive in.
    /// With -removeOnRefresh the first reply removes the original github.com / octo-studio1 only.
    func refresh() async {
        guard !refreshing else { return }
        refreshing = true
        do { try await Task.sleep(for: .seconds(delay * 2)) } catch { refreshing = false; return }
        guard !Task.isCancelled else { refreshing = false; return }
        if let id = removeOnRefresh {
            removeOnRefresh = nil
            if items.contains(where: { $0.id == id }) {
                if selection == id || deleteTarget == id { clearTransient() }
                remove(id)
            }
        }
        refreshing = false
        announce("Library refreshed. \(items.count == 1 ? "1 item" : "\(items.count) items").")
    }

    func announce(_ s: String) { AccessibilityNotification.Announcement(s).post() }
}

enum Fixture {
    static let pairs = [("github.com", "octo-studio2"), ("gitlab.example", "octo-studio9"),
                        ("notes.example", "sample-user"), ("backup.home", "family-share"),
                        ("github.com", "octo-studio3"), ("calendar.example", "sample-user")]
}
