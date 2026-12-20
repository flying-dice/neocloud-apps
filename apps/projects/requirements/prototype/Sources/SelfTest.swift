// Every story's rules, checked without a window: launch with -selftest (xcrun simctl launch --console-pty <device>
// dev.neocloud.projects.prototype -selftest). Prints PASS or FAIL per criterion, then ALL PASS or SOME FAILED.
import Foundation

enum SelfTest {
    static func run() -> Bool {
        var ok = true, total = 0
        func check(_ name: String, _ passed: Bool) { total += 1; print((passed ? "PASS " : "FAIL ") + name); if !passed { ok = false } }
        func titles(_ store: Store, _ key: String, _ status: Status) -> [String] { store.issues(store.project(key)!, status).map(\.title) }
        let base = sampleStore()

        // 001 Browse projects
        check("001 projects keep the order they were made", base.projects.map(\.key) == ["WEB", "APP", "LAB", "GDN", "LONGK"])
        check("001 each counts its issues not yet done", base.open(base.project("WEB")!) == 5 && base.open(base.project("GDN")!) == 0)
        let browsing = AppModel()
        check("001 the first project is open at launch", browsing.project == "WEB")
        browsing.open(project: "APP")
        check("001 choosing another opens it", browsing.project == "APP" && browsing.item == nil)
        browsing.store.deleteProject("APP"); browsing.reconcile()
        check("001 a project deleted elsewhere falls back to the first left", browsing.project == "WEB")
        check("001 with no projects, nothing is open", AppModel(store: Store()).project == nil)

        // 002 Create a project
        check("002 a key is suggested from the name", suggestKey("Website") == "WEB" && suggestKey("Home Lab") == "HL" && suggestKey("9 Lives Cat") == "LC")
        check("002 the key rule is told in one sentence", base.keyProblem("1AB") == "A key is two to five letters or digits, a letter first, like WEB.")
        check("002 a key in use is told", base.keyProblem("web") == "Another project has the key WEB.")
        check("002 a project needs a name and a valid key", !base.canAddProject(name: "", key: "ZZ") && !base.canAddProject(name: "x", key: "WEB") && base.canAddProject(name: "x", key: "zz"))
        check("002 a name over 60 is told", base.nameProblem(String(repeating: "n", count: 61)) == "A name is at most 60 characters.")
        let creating = AppModel()
        creating.addProject(name: "Bakery", key: "BKY")
        check("002 once made, the new project is open on its issues", creating.project == "BKY" && creating.segment == .issues)
        check("002 colours follow the rotation", creating.store.project("BKY")?.colourName == "Teal")
        creating.deleteProject("BKY"); creating.addProject(name: "Next", key: "NXT")
        check("002 a delete never makes a colour repeat early", creating.store.project("NXT")?.colourName == "Indigo")

        // 003 Delete a project
        let deleting = AppModel(); deleting.open(project: "WEB"); deleting.item = .issue("WEB-1")
        deleting.deleteProject("WEB")
        check("003 its issues and pages go with it", deleting.store.find(issue: "WEB-1") == nil && deleting.store.project("WEB") == nil)
        check("003 the person lands on the projects left", deleting.project == "APP" && deleting.item == nil)

        // 004 See where the work stands
        check("004 high to low, then the order made", titles(base, "WEB", .todo) == ["Fix the footer links", "Write the pricing copy", "Choose a hero image"])
        check("004 each status holds only its own", titles(base, "WEB", .doing).count == 2 && titles(base, "WEB", .done).count == 2)
        check("004 an empty status is empty, not missing", titles(base, "LAB", .done).isEmpty)
        var viewing = AppModel(); viewing.setView(.columns)
        check("004 each project remembers how its statuses are seen", viewing.current?.view == .columns && viewing.store.project("APP")?.view == .list)
        viewing = AppModel()

        // 005 Add an issue
        let adding = AppModel(); adding.open(project: "WEB")
        let newKey = adding.quickAdd("  Fix 404 ")
        let added: Issue? = adding.store.project("WEB")?.issues.last
        let plain = added?.type == .task && added?.priority == .medium && added?.status == .todo && added?.title == "Fix 404"
        check("005 a title alone adds a medium task in To Do with the next key", newKey == "WEB-8" && plain)
        check("005 a blank title adds nothing", adding.quickAdd("   ") == nil && adding.current?.issues.count == 8)
        check("005 a title stops at 200 characters", adding.quickAdd(String(repeating: "t", count: 250)) == "WEB-9" && adding.store.project("WEB")?.issues.last?.title.count == 200)
        adding.deleteIssue("WEB-9")
        check("005 a used key is never used again", adding.quickAdd("Again") == "WEB-10")

        // 006 Move an issue
        let moving = AppModel(); let before = moving.store
        moving.move("WEB-1", to: .doing)
        check("006 a move changes the status at once", titles(moving.store, "WEB", .doing).first == "Fix the footer links")
        moving.move("WEB-1", to: .todo)
        check("006 moving back is the same one step", titles(moving.store, "WEB", .todo) == titles(before, "WEB", .todo))
        let still = moving.store; moving.move("WEB-2", to: .todo)
        check("006 moving to its own status changes nothing", moving.store == still)

        // 007 Find an issue
        check("007 a key finds its issue", base.search("web-1").first?.title == "Fix the footer links")
        check("007 part of a title finds issues and pages across projects", base.search("pricing").count == 2 && base.search("release").count == 1)
        check("007 a match names its project and status", base.search("crash").first?.detail == "APP-1 · To Do · Mobile App")
        let finding = AppModel(); finding.query = "crash"; finding.openMatch(base.search("crash")[0])
        check("007 choosing a match opens it in its project", finding.project == "APP" && finding.item == .issue("APP-1") && finding.query.isEmpty)

        // 008 Edit an issue
        var editing = sampleStore(); let stamp = editing.find(issue: "WEB-2").map { editing.projects[$0.project].issues[$0.issue].updated }
        editing.update("WEB-2", title: "   ")
        check("008 a blank title goes back", editing.projects[0].issues[1].title == "Write the pricing copy" && editing.projects[0].issues[1].updated == stamp)
        editing.update("WEB-2", priority: .medium)
        check("008 an unchanged value writes nothing", editing.projects[0].issues[1].updated == stamp)
        editing.update("WEB-2", type: .bug)
        check("008 a change is kept and stamped", editing.projects[0].issues[1].type == .bug && editing.projects[0].issues[1].updated == Store.clock())
        editing.update("WEB-2", desc: String(repeating: "d", count: 6000))
        check("008 a description stops at 5,000", editing.projects[0].issues[1].desc.count == 5000)

        // 009 Delete an issue
        let removing = AppModel(); removing.item = .issue("WEB-3"); removing.deleteIssue("WEB-3")
        check("009 the issue goes and the person is back in the project", removing.store.find(issue: "WEB-3") == nil && removing.item == nil && removing.project == "WEB")

        // 010 Browse pages
        let tree = base.tree(base.project("WEB")!)
        check("010 pages in the order made, each followed by those under it", tree.map(\.page.title) == ["Design", "Colours", "Typography", "Launch plan", "Notes"])
        check("010 a page under another sits a step in", tree.map(\.depth) == [0, 1, 1, 0, 0])
        check("010 a row starts with the text's first line", firstLine("## Principles\n- Say less") == "Principles")

        // 011 Read and write a page
        let writing = AppModel(); writing.show(.pages); writing.newPage()
        check("011 a new page isn't made until it is kept", writing.store.project("WEB")?.pages.count == 5 && writing.draft?.id == nil)
        writing.draft?.body = "Text"
        check("011 a page can't be kept with a blank title, and says why", !writing.canKeepDraft && writing.draftProblem == "A page needs a title.")
        writing.draft?.title = "Roadmap"; writing.keepDraft()
        check("011 kept, the new page is made and opens", writing.store.project("WEB")?.pages.last?.title == "Roadmap" && writing.item == .page("WEB", 6) && writing.draft == nil)
        writing.edit(page: 6)
        check("011 nothing changed, nothing to keep", writing.draft != nil && !writing.canKeepDraft)
        writing.draft?.title = String(repeating: "x", count: 121)
        check("011 a title over 120 can't be kept", writing.store.pageProblem(title: writing.draft!.title, body: "") == "A title is at most 120 characters.")
        check("011 code keeps its lines", blocks(of: "```\nlet a = 1\nlet b = 2\n```") == [.code("let a = 1\nlet b = 2")])

        // 012 Add a page under a page
        let nesting = AppModel(); nesting.show(.pages); nesting.item = .page("WEB", 1); nesting.newPage(under: 1)
        check("012 a new page under the open one is pushed over it", nesting.path == [.newPage("WEB", 1)] && nesting.item == .page("WEB", 1))
        nesting.draft?.title = "Spacing"; nesting.keepDraft()
        check("012 kept, it sits under its parent, and back returns to the parent", nesting.store.project("WEB")?.pages.last?.parent == 1 && nesting.path == [.page("WEB", 6)])
        nesting.newPage(under: 1); nesting.discardDraft()
        check("012 discarding a new page returns to its parent", nesting.path == [.page("WEB", 6)] || nesting.path.isEmpty)

        // 013 Delete a page
        let pruning = AppModel(); pruning.show(.pages); pruning.item = .page("WEB", 1)
        check("013 the pages under it are counted", pruning.store.descendants(pruning.current!, of: 1).count == 2)
        pruning.deletePage(1)
        check("013 the page and those under it go; the person lands on the pages", pruning.current?.pages.map(\.title) == ["Launch plan", "Notes"] && pruning.item == nil)
        let pruningChild = AppModel(); pruningChild.item = .page("WEB", 2); pruningChild.deletePage(2)
        check("013 deleting a page under another lands on its parent", pruningChild.item == .page("WEB", 1))

        // 014 Keep or discard
        let leaving = AppModel(); leaving.item = .page("WEB", 4); leaving.edit(page: 4)
        check("014 nothing changed is not dirty", leaving.draft?.dirty == false)
        leaving.draft?.body += " More."
        check("014 a change is dirty", leaving.draft?.dirty == true)
        leaving.discardDraft()
        check("014 discarding leaves the page as it was kept", leaving.store.project("WEB")?.pages.first { $0.id == 4 }?.body.hasSuffix("More.") == false)

        // 015 Recover from a failure
        let gone = AppModel(); gone.item = .page("WEB", 5); gone.edit(page: 5); gone.draft?.body = "Mine"
        gone.store.deletePage(project: 0, id: 5); gone.reconcile()
        check("015 a page deleted elsewhere can't be kept, and the text stays", gone.draft?.deletedElsewhere == true && !gone.canKeepDraft && gone.draft?.body == "Mine")

        // 016 to 020 Agents
        var agent = sampleStore()
        check("016 list by project and status", (try? agent.listIssues(project: " web ", status: "doing").get().map(\.key)) == ["WEB-4", "WEB-5"])
        check("016 an unknown project is told", agent.listIssues(project: "Nope").message == "There is no project called Nope.")
        check("016 an unknown status is told", agent.listIssues(status: "later").message == "A status is todo, doing or done.")
        check("017 an issue always starts in To Do", (try? agent.agentAddIssue(project: "LAB", title: "Label the cables", type: "task", priority: "low").get().status) == "todo")
        check("017 a bad type is told", agent.agentAddIssue(project: "LAB", title: "x", type: "epic").message == "A type is task, bug or story.")
        check("017 a blank title is told", agent.agentAddIssue(project: "LAB", title: " ").message == "An issue needs a title.")
        check("018 a move by key, ignoring case", (try? agent.agentMove(key: "web-1", status: "done").get().status) == "done")
        check("018 an unknown key is told", agent.agentMove(key: "WEB-99", status: "done").message == "There is no issue called WEB-99.")
        check("019 a page by title, ignoring case", (try? agent.readPage(project: "Website", title: "design").get().id) == 1)
        check("019 an unknown page is told", agent.readPage(project: "WEB", title: "Nope").message == "There is no page called Nope in Website.")
        check("020 a new title creates", (try? agent.writePage(project: "WEB", title: "FAQ", body: "Q", under: "Design").get()) == true)
        check("020 an existing title is replaced", (try? agent.writePage(project: "WEB", title: "faq", body: "A").get()) == false)
        check("020 an unknown parent is told", agent.writePage(project: "WEB", title: "X", body: "", under: "Nope").message == "There is no page called Nope in Website.")

        // 021 Agents' changes arrive
        let live = AppModel(); live.item = .page("WEB", 4); live.edit(page: 4); live.draft?.body = "Mine"
        live.agentWrote(project: "WEB", title: "Launch plan", body: "Theirs")
        check("021 an agent's write never overwrites the draft, and the person is told", live.draft?.body == "Mine" && live.draft?.changedElsewhere == true)
        live.keepDraft()
        check("021 keeping replaces the agent's version", live.store.project("WEB")?.pages.first { $0.id == 4 }?.body == "Mine")
        let closing = AppModel(); closing.item = .issue("WEB-2"); closing.store.deleteIssue("WEB-2"); closing.reconcile()
        check("021 an open issue deleted elsewhere closes", closing.item == nil)

        print(ok ? "ALL PASS (\(total) checks)" : "SOME FAILED (\(total) checks)")
        return ok
    }
}
