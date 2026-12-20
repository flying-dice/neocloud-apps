// The Keychain's state and its rules, with no UI: what the stories say must be true, so -selftest can check them
// without a window (SelfTest.swift). The views only read this and call its actions.
//
// Every password in this file is an obviously fake sample.
import Foundation
import Observation

/// One item the node keeps: a service and an account. Its password stays in the keychain until the person asks.
struct Item: Identifiable, Hashable {
    let id: Int
    var service: String
    var account: String
}

/// What the keychain holds for a service and account (the sample keychain's side of things).
enum Secret: Equatable {
    case text(String)
    /// Held, but not text: it can't be shown (story 004).
    case notText
    /// The keychain is locked, or said no when asked.
    case locked
}

/// The places (story 002): every item, or one account's.
enum Scope: Hashable {
    case all
    case account(String)
    var title: String {
        switch self {
        case .all: "All Items"
        case .account(let name): name
        }
    }
}

/// Opening the keychain (story 014).
enum Phase: Equatable {
    case opening
    case ready
    /// The node has no usable credential store: its own reason.
    case unavailable(String)
    /// The node didn't answer, or answered something Keychain can't read.
    case failed
}

/// The open item's password (story 004).
enum Reveal: Equatable {
    case hidden
    case asking
    case shown(String)
    case refused(String)
}

/// What was copied last, so the place it was copied from can say so (story 005).
enum Copied: Equatable { case account, password }

/// The New Item form (stories 006–008).
struct Draft: Equatable {
    var service = ""
    var account = ""
    var password = ""
    var isEmpty: Bool { service.isEmpty && account.isEmpty && password.isEmpty }
    var trimmedService: String { service.trimmingCharacters(in: .whitespacesAndNewlines) }
    var trimmedAccount: String { account.trimmingCharacters(in: .whitespacesAndNewlines) }
    /// Add is possible once service and account have something besides spaces.
    var canAdd: Bool { !trimmedService.isEmpty && !trimmedAccount.isEmpty }
}

/// The sentences the person reads (one per refusal, each with a next step).
enum Words {
    static let duplicate = "This item is here already."
    static let missing = "The keychain has no password for this service and account. Type one to keep it."
    static let held = "The keychain already has a password for this service and account. Leave the password empty to list it here."
    static let locked = "The keychain is locked or said no. Unlock it, then try again."
    static let gone = "The keychain no longer has this password. Delete the item, then add it again if you still need it."
    static let notText = "This password isn’t text, so it can’t be shown."
    static let noAnswer = "The node didn’t answer. Try again."
    static let deleteRefused = "The keychain didn’t delete this item. Unlock it, then try again."
    static let addFooter = "Leave the password empty for an item the keychain already has."
    static func limit(_ field: String, _ n: Int) -> String { "Use \(n.formatted()) characters or fewer for the \(field)." }
    static func count(_ n: Int) -> String { n == 1 ? "1 Item" : "\(n) Items" }
}

enum Limits { static let field = 200, password = 4000 }

/// A request to the keychain, answered later (the sample keychain waits, as a real one may while it asks the person).
enum Request {
    case show(Item)
    case add(Draft)
    case delete(Item)
}

enum Answer {
    case password(String)
    case refused(String)
    case added(Item)
    case deleted
    case noAnswer
}

@MainActor @Observable
final class Store {
    private(set) var phase: Phase = .ready
    private(set) var items: [Item] = []
    /// The chosen place; nil is All Items (a List's selection is optional).
    var scope: Scope? = .all {
        didSet {
            guard scope != oldValue else { return }
            // Story 002: choosing an account that doesn't hold the open item closes it.
            if let item = selectedItem, !inScope(item) { selection = nil }
        }
    }
    var query = "" {
        didSet {
            guard query != oldValue else { return }
            // Story 004: a search that hides the open item forgets its password (and closes it).
            if let item = selectedItem, !matches(item) { selection = nil }
        }
    }
    var selection: Int? = nil {
        didSet { if selection != oldValue { forget() } }
    }
    private(set) var reveal: Reveal = .hidden
    private(set) var copied: Copied?
    /// The clipboard as the model sees it: what was copied, and whether it is marked concealed (story 005).
    private(set) var clipboard: (text: String, concealed: Bool)?
    private(set) var deleting = false
    private(set) var deleteError: String?

    // The New Item form.
    var draft = Draft() { didSet { if draft != oldValue { addError = nil } } }
    private(set) var adding = false
    private(set) var addError: String?

    /// The sample keychain: what it holds, by service and account (some held but not listed, to adopt).
    private(set) var keychain: [String: Secret] = [:]
    /// The answers' waiting time, and whether answers are held back (captures of the waiting states).
    var delay: Double = 0.9
    var hold = false
    /// Items whose delete the keychain refuses.
    var refuseDelete: Set<Int> = []
    /// Asks the keychain; the default waits `delay` and answers from the sample keychain. Tests replace it.
    var ask: ((Request, @escaping (Answer) -> Void) -> Void)!
    private var nextID = 100
    /// Each request's ticket: an answer for an older ticket is stale and changes nothing (stories 004, 013).
    private var ticket = 0

    init(sample: Bool = true) {
        ask = { [unowned self] request, done in
            guard !self.hold else { return }
            DispatchQueue.main.asyncAfter(deadline: .now() + self.delay) { done(self.answer(request)) }
        }
        guard sample else { return }
        let rows: [(String, String, Secret)] = [
            ("github.com", "alex@example.com", .text("sample-Il1O0-correct-horse")),
            ("github.com", "build-bot", .text("ghp_SAMPLEonlyNOTreal000000000000")),
            ("host10.lan", "admin", .text("sample-admin-10")),
            ("host2.lan", "admin", .text("sample-admin-2")),
            ("mail.example.com", "alex@example.com", .locked),
            ("nas.home", "admin", .text("sample nas passphrase with spaces")),
            ("registry.example.com", "build-bot", .notText),
            ("router.local", "admin", .text("sample-router")),
            ("staging-database-cluster.eu-west.internal.example.com", "deploy-automation-service-account",
             .text("sample-" + String(repeating: "x7Kq9", count: 18))),
            ("vpn.example.com", "alex@example.com", .text("sample-vpn")),
        ]
        for (i, row) in rows.enumerated() {
            items.append(Item(id: i + 1, service: row.0, account: row.1))
            keychain[Self.key(row.0, row.1)] = row.2
        }
        // Held by the keychain but not listed: adding it with no password lists it (story 007).
        keychain[Self.key("ci.example.com", "build-bot")] = .text("sample-ci")
        // Listed, but the keychain no longer holds it (story 004's "no longer there").
        items.append(Item(id: 11, service: "wiki.example.com", account: "alex@example.com"))
        items = Self.sorted(items)
    }

    static func key(_ service: String, _ account: String) -> String { service.lowercased() + "\u{1F}" + account }

    // MARK: Derived

    static func sorted(_ items: [Item]) -> [Item] {
        items.sorted {
            let s = $0.service.localizedStandardCompare($1.service)
            return s == .orderedSame ? $0.account.localizedStandardCompare($1.account) == .orderedAscending : s == .orderedAscending
        }
    }

    var accounts: [(name: String, count: Int)] {
        Dictionary(grouping: items, by: \.account)
            .map { (name: $0.key, count: $0.value.count) }
            .sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    func inScope(_ item: Item) -> Bool {
        if case .account(let name) = scope ?? .all { return item.account == name }
        return true
    }

    private var trimmedQuery: String { query.trimmingCharacters(in: .whitespacesAndNewlines) }

    func matches(_ item: Item) -> Bool {
        let q = trimmedQuery
        guard !q.isEmpty else { return true }
        let options: String.CompareOptions = [.caseInsensitive, .diacriticInsensitive]
        return item.service.range(of: q, options: options) != nil || item.account.range(of: q, options: options) != nil
    }

    var visible: [Item] { phase == .ready ? items.filter { inScope($0) && matches($0) } : [] }
    var scoped: [Item] { items.filter(inScope) }
    var selectedItem: Item? { items.first { $0.id == selection } }

    // MARK: Opening (story 014)

    func open(as phase: Phase) { self.phase = phase }

    func retry() {
        phase = .opening
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { self.phase = .ready }
    }

    func empty() { items = []; keychain = [:] }

    // MARK: Show, hide, copy (stories 004, 005)

    func show() {
        guard let item = selectedItem, reveal != .asking else { return }
        ticket += 1
        let mine = ticket
        reveal = .asking
        ask(.show(item)) { [weak self] answer in
            guard let self, self.ticket == mine, self.selection == item.id else { return }   // stale: changes nothing
            switch answer {
            case .password(let text): self.reveal = .shown(text)
            case .refused(let why): self.reveal = .refused(why)
            case .noAnswer: self.reveal = .refused(Words.noAnswer)
            default: break
            }
        }
    }

    func hide() { forget() }

    /// Forget the password: hidden again, any answer on its way is stale, and a copied password leaves the clipboard.
    func forget() {
        ticket += 1
        reveal = .hidden
        copied = nil
        deleteError = nil
        if clipboard?.concealed == true { clipboard = nil }
    }

    func copyPassword() {
        guard case .shown(let text) = reveal else { return }
        clipboard = (text, true)
        copied = .password
    }

    func copyAccount() {
        guard let item = selectedItem else { return }
        clipboard = (item.account, false)
        copied = .account
    }

    // MARK: Add (stories 006–008)

    /// The first refusal the form can tell before asking the keychain, or nil.
    func check(_ draft: Draft) -> String? {
        if draft.trimmedService.count > Limits.field { return Words.limit("service", Limits.field) }
        if draft.trimmedAccount.count > Limits.field { return Words.limit("account", Limits.field) }
        if draft.password.count > Limits.password { return Words.limit("password", Limits.password) }
        let service = draft.trimmedService, account = draft.trimmedAccount
        if items.contains(where: { $0.service.caseInsensitiveCompare(service) == .orderedSame && $0.account == account }) {
            return Words.duplicate
        }
        return nil
    }

    /// Adds the draft; `done` is called with true once the item is kept (the form then closes).
    func add(done: @escaping (Bool) -> Void) {
        guard draft.canAdd, !adding else { return }
        if let refusal = check(draft) { addError = refusal; return }
        adding = true
        ask(.add(draft)) { [weak self] answer in
            guard let self else { return }
            self.adding = false
            switch answer {
            case .added(let item):
                self.items = Self.sorted(self.items + [item])
                if !self.inScope(item) { self.scope = .all }
                if !self.matches(item) { self.query = "" }
                self.selection = item.id
                self.draft = Draft()
                done(true)
            case .refused(let why): self.addError = why; done(false)
            default: self.addError = Words.noAnswer; done(false)
            }
        }
    }

    // MARK: Delete (story 009)

    func delete(done: @escaping () -> Void = {}) {
        guard let item = selectedItem, !deleting else { return }
        deleting = true
        deleteError = nil
        ask(.delete(item)) { [weak self] answer in
            guard let self else { return }
            self.deleting = false
            switch answer {
            case .deleted:
                self.forget()
                self.items.removeAll { $0.id == item.id }
                self.selection = nil
                if case .account(let name) = self.scope ?? .all, !self.items.contains(where: { $0.account == name }) { self.scope = .all }
                done()
            case .refused(let why): self.deleteError = why
            default: self.deleteError = Words.noAnswer
            }
        }
    }

    // MARK: The sample keychain

    func answer(_ request: Request) -> Answer {
        switch request {
        case .show(let item):
            switch keychain[Self.key(item.service, item.account)] {
            case .text(let text): return .password(text)
            case .notText: return .refused(Words.notText)
            case .locked: return .refused(Words.locked)
            case nil: return .refused(Words.gone)
            }
        case .add(let draft):
            let key = Self.key(draft.trimmedService, draft.trimmedAccount)
            if draft.password.isEmpty {
                guard keychain[key] != nil else { return .refused(Words.missing) }   // adopt: the keychain unchanged
            } else {
                guard keychain[key] == nil else { return .refused(Words.held) }      // never replaced
                keychain[key] = .text(draft.password)
            }
            nextID += 1
            return .added(Item(id: nextID, service: draft.trimmedService, account: draft.trimmedAccount))
        case .delete(let item):
            if refuseDelete.contains(item.id) { return .refused(Words.deleteRefused) }
            keychain[Self.key(item.service, item.account)] = nil
            return .deleted
        }
    }
}
