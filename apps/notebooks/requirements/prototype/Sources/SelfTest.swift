// `-selftest`: the stories' rules, run on the model without a window. Prints PASS or FAIL for each and exits.
import Foundation

enum SelfTest {
    static func run() -> Bool {
        var ok = true
        func check(_ name: String, _ condition: Bool) {
            print((condition ? "PASS " : "FAIL ") + name)
            ok = ok && condition
        }
        let now = Date()
        let store = Store(now: now)

        // 001 Browse
        let sections = store.sections(in: .all)
        check("001 bookmarked notes come first", sections.first?.title == "Bookmarked" && sections.first?.notes.allSatisfy(\.bookmarked) == true)
        let rest = sections.dropFirst().flatMap(\.notes)
        check("001 the rest most recent first", zip(rest, rest.dropFirst()).allSatisfy { $0.updated >= $1.updated })
        check("001 excerpt skips headings and marks", Rules.excerpt("# Launch plan\n\nThe **beta** opens on [[Pricing|tiers]].") == "The beta opens on tiers.")
        check("001 a note with only headings shows its first", Rules.excerpt("## Only a heading") == "Only a heading")
        check("001 times: clock, Yesterday, date", Rules.time(now, now: now).contains(":")
              && Rules.time(now.addingTimeInterval(-86400), now: now) == "Yesterday")

        // 002 Write
        let a = store.newNote(), b = store.newNote()
        check("002 new notes are Untitled, then Untitled 2", a.title == "Untitled" && b.title == "Untitled 2")
        check("002 a new note opens ready to write", store.writing && store.selection == b.id)
        store.query = "x"; let c = store.newNote()
        check("002 a new note clears the search", store.query.isEmpty && c.title == "Untitled 3")

        // 004 Links, 005 backlinks
        check("004 link forms", Rules.links("[[A]] [[B|shown]] [[C#Heading]] `[[D]]`") == ["A", "B", "C"])
        check("004 no links in fenced code", Rules.links("```\n[[A]]\n```") == [])
        let launch = store.note(1)!
        check("005 backlinks list the notes linking here", Set(store.backlinks(launch).map(\.note.id)) == [2, 4, 7])
        store.follow("Support playbook")
        check("004 following a missing link makes the note", store.openNote?.title == "Support playbook" && store.writing)
        check("005 a made note lists where it came from", store.backlinks(store.openNote!).map(\.note.id) == [1])

        // 006 Tags
        check("006 tag rules", Rules.tags("# Heading\n#Launch #1 #a/b [[N#h]] https://x.y/#frag `#code`") == ["launch", "a/b"])
        check("006 tags in name order with counts", store.tags.map(\.tag) == store.tags.map(\.tag).sorted() && store.tags.first { $0.tag == "launch" }?.count == 5)

        // 007 Search
        let hits = store.search("launch")
        check("007 title matches first", hits.first?.titleMatch == true && hits.first?.note.id == 1)
        check("007 plain text", store.search("%").isEmpty && store.search("[[Pricing").map(\.note.id) == [1])

        // 008 Go to Note
        let found = Rules.goto("pr", in: store.notebookNotes)
        check("008 prefix before contains", found.first?.title == "Pricing" || found.first?.title == "Press kit")
        check("008 at most 8", Rules.goto("", in: store.notebookNotes).count == 8)

        // 009 Today
        store.openToday(); let today = store.selection
        store.openToday()
        check("009 today's note once a day", store.selection == today && store.openNote?.title == Rules.dayTitle(now))

        // 010 Rename
        check("010 title rules", store.titleProblem("", for: 1) != nil && store.titleProblem("a#b", for: 1) != nil
              && store.titleProblem("pricing", for: 1) != nil && store.titleProblem("LAUNCH PLAN", for: 1) == nil)
        check("010 links that will follow", store.linksChanging(1) == 3)
        store.rename(1, to: "Beta launch")
        check("010 rename rewrites links and the heading", store.note(2)!.body.contains("[[Beta launch]]") && store.note(1)!.body.hasPrefix("# Beta launch"))
        check("010 rename keeps shown text and heading", Rules.rewrite("[[Old|x]] [[old#h]] `[[Old]]`", from: "Old", to: "New") == "[[New|x]] [[New#h]] `[[Old]]`")

        // 002, 003, 010 The title shows once while writing (decisions/004)
        let titled = Store(now: now)
        titled.open(1); titled.writing = true
        check("002 a leading # Title is the title line, not text", !titled.draft.hasPrefix("#") && titled.draft.hasPrefix("The public beta")
              && titled.draftBody() == titled.note(1)!.body)
        check("002 text without one has none", Rules.head("Two tiers", title: "Pricing").isEmpty && Rules.head("# Other\n", title: "Pricing").isEmpty)
        titled.draft += "\nMore."
        titled.rename(1, to: "Beta launch plan")
        check("010 renaming while writing keeps the text and the heading follows", titled.note(1)!.body.hasPrefix("# Beta launch plan\n")
              && titled.note(1)!.body.hasSuffix("More.") && !titled.draft.hasPrefix("#") && titled.draftTitle == "Beta launch plan")
        titled.save = .failed
        titled.rename(1, to: "Held")
        check("016 no rename while a save is failing", titled.note(1)!.title == "Beta launch plan")
        titled.chooseNotebook(2)
        check("016 no other notebook while a save is failing", titled.notebook == 1)

        // 012 Delete, 013 Notebooks
        store.place = .tag("marketing"); store.delete(7)
        check("012 a tag nobody carries returns to All Notes", store.place == .all)
        check("013 notebook name rules", Rules.notebookProblem("research", others: store.notebooks.map(\.name)) != nil
              && Rules.notebookProblem(String(repeating: "x", count: 61), others: []) != nil)
        store.chooseNotebook(2)
        check("013 changing notebook clears the note and search", store.selection == nil && store.query.isEmpty && store.place == .all)
        for id in store.notebooks.map(\.id) { store.deleteNotebook(id) }
        check("013 there is always a notebook", store.notebooks.count == 1)

        // 014 Graph
        let fresh = Store(now: now)
        let one = Rules.layout(fresh.notebookNotes, edges: fresh.edges), two = Rules.layout(fresh.notebookNotes, edges: fresh.edges)
        check("014 the same picture every time", one.keys.sorted() == two.keys.sorted() && one.allSatisfy { two[$0.key]! == $0.value })
        check("014 no line to a missing note", !fresh.edges.contains { fresh.note($0.0) == nil || fresh.note($0.1) == nil })

        // 015 Tasks
        fresh.toggleTask(6, line: 2)
        check("015 a task ticks", fresh.note(6)!.body.components(separatedBy: "\n")[2] == "- [x] Store text")

        print(ok ? "ALL PASS" : "SOME FAILED")
        return ok
    }
}
