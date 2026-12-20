// -selftest: the stories' rules, checked on the model with no window. Prints PASS or FAIL per criterion, then exits
// (status 1 if any failed). The keychain's answers are held and released by hand, to check stale answers.
import Foundation

@MainActor
enum SelfTest {
    static func run() -> Never {
        var failures = 0
        func check(_ name: String, _ ok: Bool) {
            print((ok ? "PASS " : "FAIL ") + name)
            if !ok { failures += 1 }
        }
        /// A store whose keychain answers only when the test says.
        func held() -> (Store, () -> [(Request, (Answer) -> Void)]) {
            let store = Store()
            var queue: [(Request, (Answer) -> Void)] = []
            store.ask = { request, done in queue.append((request, done)) }
            return (store, { defer { queue = [] }; return queue })
        }

        // 001
        let store = Store()
        let order = store.items.map { "\($0.service)/\($0.account)" }
        check("001 sorted by service, then account", order.first == "github.com/alex@example.com" && order[1] == "github.com/build-bot")
        check("001 digit runs read as numbers (host2 before host10)",
              order.firstIndex(of: "host2.lan/admin")! < order.firstIndex(of: "host10.lan/admin")!)
        check("001 the count reads \"1 Item\" and \"11 Items\"", Words.count(1) == "1 Item" && Words.count(store.items.count) == "11 Items")

        // 002
        store.scope = .account("admin")
        check("002 an account shows only its items", store.visible.allSatisfy { $0.account == "admin" } && store.visible.count == 4)
        check("002 each account in use with its count", store.accounts.first { $0.name == "admin" }?.count == 4)
        store.scope = .all
        store.selection = store.items.first { $0.account == "build-bot" }!.id
        store.scope = .account("admin")
        check("002 choosing an account without the open item closes it", store.selection == nil)
        store.scope = .all

        // 003
        store.query = "GITHUB"
        check("003 search ignores case", store.visible.count == 2)
        store.query = "   "
        check("003 only spaces shows every item", store.visible.count == store.items.count)
        store.query = "nothing-like-this"
        check("003 nothing matches", store.visible.isEmpty)
        store.query = ""

        // 004
        do {
            let (s, drain) = held()
            s.selection = s.items[0].id
            check("004 opening an item reads nothing", s.reveal == .hidden && drain().isEmpty)
            s.show()
            let first = drain()
            check("004 asking reads the keychain, and waits", s.reveal == .asking && first.count == 1)
            s.hide()
            first[0].1(.password("sample"))
            check("004 an answer after Hide shows nothing", s.reveal == .hidden)
            s.show(); let a = drain(); s.hide(); s.show(); let b = drain()
            a[0].1(.password("first"))
            check("004 asking twice: the first answer is stale", s.reveal == .asking)
            b[0].1(.password("second"))
            check("004 the second answer shows", s.reveal == .shown("second"))
            s.selection = s.items[1].id
            check("004 another item forgets the password", s.reveal == .hidden)
            s.show(); let c = drain(); s.query = "zzz"
            c[0].1(.password("late"))
            check("004 a search that hides the item forgets it", s.selection == nil && s.reveal == .hidden)
            s.query = ""
            let locked = Store(); locked.selection = locked.items.first { $0.service == "mail.example.com" }!.id
            check("004 a locked keychain's refusal", locked.answer(.show(locked.selectedItem!)) .isRefusal(Words.locked))
            let gone = locked.items.first { $0.service == "wiki.example.com" }!
            check("004 a password no longer there", locked.answer(.show(gone)).isRefusal(Words.gone))
            let notText = locked.items.first { $0.service == "registry.example.com" }!
            check("004 a password that isn't text", locked.answer(.show(notText)).isRefusal(Words.notText))
        }

        // 005
        do {
            let (s, drain) = held()
            s.selection = s.items[0].id
            s.copyPassword()
            check("005 no copying a hidden password", s.clipboard == nil)
            s.copyAccount()
            check("005 the account copies at any time", s.clipboard?.text == "alex@example.com" && s.copied == .account)
            s.show(); drain()[0].1(.password("pw"))
            s.copyPassword()
            check("005 a copied password is concealed", s.clipboard?.concealed == true && s.copied == .password)
            s.hide()
            check("005 Hide takes the password off the clipboard", s.clipboard == nil && s.copied == nil)
        }

        // 006, 007
        do {
            let (s, drain) = held()
            s.draft = Draft(service: "  ", account: "x")
            check("006 blank service can't be added", !s.draft.canAdd)
            s.draft = Draft(service: String(repeating: "a", count: 200), account: "x", password: "p")
            check("006 200 characters are kept", s.check(s.draft) == nil)
            s.draft.service += "a"
            check("006 201 are refused, naming the field", s.check(s.draft) == Words.limit("service", 200))
            s.draft = Draft(service: String(repeating: "😀", count: 200), account: "x", password: "p")
            check("006 an emoji counts as one character", s.check(s.draft) == nil)
            s.draft = Draft(service: "x", account: "y", password: String(repeating: "p", count: 4001))
            check("006 a password over 4,000 is refused", s.check(s.draft) == Words.limit("password", 4000))
            s.draft = Draft(service: " GitHub.com ", account: "alex@example.com", password: "p")
            s.add { _ in }
            check("006 a listed item is refused", s.addError == Words.duplicate && drain().isEmpty)
            s.draft.password += "q"
            check("006 typing clears the refusal", s.addError == nil)

            let live = Store()
            live.draft = Draft(service: "ci.example.com", account: "build-bot", password: "new")
            check("006 a held password is never replaced", live.answer(.add(live.draft)).isRefusal(Words.held))
            live.draft.password = ""
            let before = live.keychain
            if case .added = live.answer(.add(live.draft)) { check("007 an empty password lists a held item", live.keychain == before) }
            else { check("007 an empty password lists a held item", false) }
            live.draft = Draft(service: "nowhere.example", account: "me")
            check("007 none held: refused", live.answer(.add(live.draft)).isRefusal(Words.missing))

            s.scope = .account("admin"); s.query = "router"
            s.draft = Draft(service: "new.example.com", account: "alex@example.com", password: "p")
            var closed = false
            s.add { closed = $0 }
            check("013 adding waits", s.adding)
            let pending = drain(); pending[0].1(s.answer(pending[0].0))
            check("006 the new item opens, hidden, filters cleared",
                  closed && s.selectedItem?.service == "new.example.com" && s.scope == .all && s.query.isEmpty && s.reveal == .hidden)
        }

        // 008
        check("008 nothing typed: nothing to discard", Draft().isEmpty && !Draft(password: "x").isEmpty)

        // 009
        do {
            let (s, drain) = held()
            s.scope = .account("deploy-automation-service-account")
            s.selection = s.scoped[0].id
            s.delete()
            check("009 deleting waits, and can't start twice", s.deleting && { s.delete(); return drain().count == 1 }())
            s.delete()
            let (s2, drain2) = held()
            s2.selection = s2.items[0].id
            s2.refuseDelete = [s2.items[0].id]
            s2.delete(); let r = drain2(); r[0].1(s2.answer(r[0].0))
            check("009 a refused delete keeps the item and says why", s2.items.count == 11 && s2.deleteError == Words.deleteRefused)
            let (s3, drain3) = held()
            s3.scope = .account("deploy-automation-service-account")
            s3.selection = s3.scoped[0].id
            s3.delete(); let d = drain3(); d[0].1(s3.answer(d[0].0))
            check("009 confirming removes it and returns to the list", s3.items.count == 10 && s3.selection == nil)
            check("002 an emptied account is gone, and All Items is chosen", s3.scope == .all && !s3.accounts.contains { $0.name == "deploy-automation-service-account" })
        }

        print(failures == 0 ? "ALL PASS" : "\(failures) FAILED")
        exit(failures == 0 ? 0 : 1)
    }
}

extension Answer {
    func isRefusal(_ words: String) -> Bool { if case .refused(let w) = self { return w == words }; return false }
}
