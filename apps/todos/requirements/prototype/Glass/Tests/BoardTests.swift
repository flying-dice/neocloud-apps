import XCTest
@testable import TodosGlass

/// Model checks. These are not interaction evidence. See TodosGlassUITests for that.
@MainActor
final class BoardTests: XCTestCase {
    private var board: Board!

    override func setUpWithError() throws {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "UTC")!
        let fixed = Date(timeIntervalSince1970: 1_781_000_000) // 9 Jun 2026
        board = Board(calendar: cal, now: { fixed })
        board.loadSample()
    }

    private func ref(_ title: String) -> TodoRef { board.todos.first { $0.title == title }!.ref }
    private func id(_ name: String) -> Int { board.lists.first { $0.name == name }!.id }
    private func add(_ d: Destination, _ text: String) -> TodoRef? {
        board.setDraft(d, text)
        return board.submit(d).flatMap { board.finish($0) }
    }

    func testCardCounts() {
        XCTAssertEqual(board.count(.smart(.today)), 2)
        XCTAssertEqual(board.count(.smart(.scheduled)), 3)
        XCTAssertEqual(board.count(.smart(.all)), 4)
        XCTAssertEqual(board.count(.smart(.flagged)), 2)
        XCTAssertEqual(board.count(.smart(.completed)), 1)
        XCTAssertEqual(board.lists.map { board.count(.list($0.id)) }, [2, 1, 1])
        XCTAssertEqual(board.lists.map(\.colour), [.blue, .purple, .green])
        XCTAssertEqual(board.visible(.smart(.today)).map(\.title),
                       ["Send the venue deposit", "Review the rollout checklist"])
    }

    func testSortOrderPerStory001() {
        board.setDue(ref("Sort the toolbox"), board.day(-3))
        XCTAssertEqual(board.visible(.smart(.all)).map(\.title),
                       ["Send the venue deposit", "Review the rollout checklist", "Book the return train", "Sort the toolbox"],
                       "All keeps creation order")
        XCTAssertEqual(board.visible(.smart(.scheduled)).first?.title, "Sort the toolbox", "Scheduled goes by day")
        _ = add(.list(id("Personal")), "Later")
        board.setDue(ref("Later"), board.day(-1))
        XCTAssertEqual(board.visible(.smart(.today)).map(\.title).prefix(3),
                       ["Sort the toolbox", "Send the venue deposit", "Later"], "same day keeps creation order")
        XCTAssertEqual(board.visible(.smart(.flagged)).map(\.title), ["Send the venue deposit", "Book the return train"])
    }

    func testDayText() {
        XCTAssertEqual(board.dayText(board.day(0)), "Today")
        XCTAssertEqual(board.dayText(board.day(-1)), "Yesterday")
        XCTAssertEqual(board.dayText(board.day(1)), "Tomorrow")
        XCTAssertEqual(board.dayText(board.day(7)), "16 Jun 2026")
    }

    func testDestinationDefaults() throws {
        let personal = id("Personal"), home = id("Home")
        for (d, due, flag) in [(Destination.smart(.today), true, false), (.smart(.flagged), false, true),
                               (.list(home), false, false)] {
            let t = try XCTUnwrap(board.todo(add(d, "New \(d)")))
            XCTAssertEqual(t.due != nil, due)
            XCTAssertEqual(t.flagged, flag)
            XCTAssertEqual(t.listID, d == .list(home) ? home : personal)
            XCTAssertEqual(board.drafts[d], "")
        }
        XCTAssertNil(board.destinationLabel(.smart(.completed)))
        XCTAssertEqual(board.destinationLabel(.smart(.today)), "New Todo in Personal · Today")
    }

    func testOversizedTitleIsRefusedWithMessage() {
        board.setDraft(.smart(.all), String(repeating: "a", count: 501))
        XCTAssertNil(board.submit(.smart(.all)))
        XCTAssertEqual(board.entryMessage[.smart(.all)], "A title can have up to 500 characters.")
        XCTAssertEqual(board.drafts[.smart(.all)]?.count, 501, "kept, not truncated")
        XCTAssertNotNil(add(.smart(.all), String(repeating: "a", count: 500)))
        XCTAssertNil(board.entryMessage[.smart(.all)])
    }

    func testNotesAreRefusedNotTruncated() {
        let r = ref("Sort the toolbox")
        XCTAssertTrue(board.setNotes(r, String(repeating: "n", count: 2000)))
        XCTAssertFalse(board.setNotes(r, String(repeating: "n", count: 2001)))
        XCTAssertEqual(board.todo(r)?.notes.count, 2000)
    }

    func testDraftsArePerDestination() {
        let work = id("Work")
        board.setDraft(.list(id("Personal")), "one")
        let p = board.submit({ board.setDraft(.list(work), "two"); return .list(work) }())!
        board.setDraft(.list(work), "two, edited while saving")
        board.finish(p)
        XCTAssertEqual(board.drafts[.list(work)], "two, edited while saving", "edited draft is kept")
        XCTAssertEqual(board.drafts[.list(id("Personal"))], "one")
    }

    func testRapidDuplicatesAreCountedThenSuppressed() {
        board.setDraft(.smart(.all), "Once")
        let first = board.submit(.smart(.all))
        XCTAssertNil(board.submit(.smart(.all)))
        XCTAssertNil(board.submit(.smart(.all)))
        XCTAssertEqual(board.attempts, 3)
        XCTAssertEqual(board.suppressed, 2)
        board.finish(first!)
        XCTAssertNil(board.submit(.smart(.all)), "cleared draft submits nothing")
        XCTAssertEqual(board.todos.filter { $0.title == "Once" }.count, 1)
    }

    /// Probe 1: a save whose list is deleted before it finishes must not land elsewhere.
    func testSaveForDeletedListIsDroppedNotRetargeted() {
        board.setDraft(.smart(.today), "Pay rent")
        let p = board.submit(.smart(.today))!
        XCTAssertEqual(p.listID, id("Personal"))
        board.deleteList(id("Personal"))
        board.selection = .smart(.today)
        XCTAssertNil(board.finish(p))
        XCTAssertFalse(board.todos.contains { $0.title == "Pay rent" })
        XCTAssertEqual(board.drafts[.smart(.today)], "Pay rent", "draft stays for an explicit submit")
        XCTAssertNil(board.failure)
    }

    /// Story 009: Retry clears the banner and keeps the text. Nothing is submitted until the person does.
    func testRetryClearsFailureThenExplicitSubmit() {
        board.selection = .list(id("Personal"))
        board.failNextSaves = 1
        board.setDraft(.list(id("Personal")), "Pay rent")
        let p = board.submit(.list(id("Personal")))!
        XCTAssertNil(board.finish(p))
        XCTAssertEqual(board.failure, p)
        board.setDraft(.list(id("Personal")), "Unrelated")
        XCTAssertTrue(board.retry(p.token))
        XCTAssertFalse(board.retry(p.token), "a used retry is stale")
        XCTAssertNil(board.failure)
        XCTAssertFalse(board.todos.contains { $0.title == "Unrelated" || $0.title == "Pay rent" })
        XCTAssertEqual(board.drafts[.list(id("Personal"))], "Unrelated")
        XCTAssertNotNil(board.finish(board.submit(.list(id("Personal")))!))
    }

    func testBannerClearsOnListChangeAndListDeletion() {
        board.failNextSaves = 2
        board.selection = .list(id("Work"))
        board.finish(board.submit({ board.setDraft(.list(id("Work")), "x"); return .list(id("Work")) }())!)
        XCTAssertNotNil(board.failure)
        board.selection = .smart(.all)
        XCTAssertNil(board.failure)
        board.selection = .list(id("Work"))
        board.finish(board.submit(.list(id("Work")))!)
        XCTAssertNotNil(board.failure)
        board.deleteList(id("Work"))
        XCTAssertNil(board.failure)
    }

    func testStaleActionsAfterIDReuse() {
        let old = ref("Sort the toolbox")
        board.delete(old)
        let fresh = add(.list(id("Work")), "Reuses the id")!
        XCTAssertEqual(fresh.id, old.id, "lowest free id is reused")
        XCTAssertFalse(board.setDone(old, from: false), "stale completion")
        XCTAssertNil(board.delete(old), "stale delete")
        XCTAssertFalse(board.rename(old, "x"))
        XCTAssertFalse(board.todo(fresh)!.done)
    }

    /// A todo id is freed and reused by an unrelated todo while a failed save waits for Retry.
    /// Replaying the old save and Retry must touch neither the reuser nor the window state.
    func testStaleRetryAfterIDReuse() throws {
        let home = Destination.list(id("Home"))
        board.selection = home
        board.failNextSaves = 1
        board.setDraft(home, "Fails")
        let failed = try XCTUnwrap(board.submit(home))
        XCTAssertNil(board.finish(failed))
        XCTAssertEqual(board.failure, failed)

        let freed = ref("Share the meeting notes")
        board.delete(freed)
        let reuser = try XCTUnwrap(board.agentAdd("Reuses the id"))
        XCTAssertEqual(reuser.id, freed.id, "the id really is reused")
        board.selectedTodo = reuser
        let before = try XCTUnwrap(board.todo(reuser))
        let openCount = board.count(.smart(.all))

        XCTAssertTrue(board.retry(failed.token))
        XCTAssertNil(board.finish(failed), "a finished save is not applied twice")
        XCTAssertFalse(board.retry(failed.token), "a used retry is stale")
        XCTAssertEqual(board.todo(reuser), before, "the reuser's payload is untouched")
        XCTAssertEqual(board.selectedTodo, reuser)
        XCTAssertEqual(board.drafts[home], "Fails")
        XCTAssertEqual(board.count(.smart(.all)), openCount)
        XCTAssertFalse(board.todos.contains { $0.title == "Fails" })
    }

    func testUndoAfterIDReuseKeepsIdentity() throws {
        let old = ref("Book the return train")
        let offer = board.delete(old)!
        board.agentAdd("Takes the id")
        let restored = try XCTUnwrap(board.undo(offer))
        XCTAssertNotEqual(restored.id, old.id)
        XCTAssertNotEqual(restored.token, old.token, "a new generation")
        XCTAssertEqual(board.todo(restored)?.created, offer.todo.created, "original place")
        XCTAssertNil(board.undo(offer), "Undo applies once")
    }

    /// Second review probe 2: callbacks captured before a delete are stale after Undo, even with the same id.
    func testCallbacksBeforeUndoAreStale() throws {
        let old = ref("Book the return train")
        board.selection = .smart(.all)
        board.setDraft(.smart(.all), "kept")
        let restored = try XCTUnwrap(board.undo(try XCTUnwrap(board.delete(old))))
        XCTAssertEqual(restored.id, old.id)
        board.selectedTodo = restored
        XCTAssertNil(board.delete(old), "replayed delete")
        XCTAssertFalse(board.setDone(old, from: false), "replayed completion")
        XCTAssertFalse(board.rename(old, "x"), "replayed rename")
        let t = try XCTUnwrap(board.todo(restored))
        XCTAssertEqual(t.title, "Book the return train")
        XCTAssertFalse(t.done)
        XCTAssertTrue(t.flagged)
        XCTAssertEqual(board.selectedTodo, restored)
        XCTAssertEqual(board.drafts[.smart(.all)], "kept")
    }

    /// Second review probe 1: a successful resubmission clears its own failure, not another list's.
    func testSuccessfulResubmitClearsObsoleteFailure() throws {
        let personal = Destination.list(id("Personal"))
        board.selection = personal
        board.failNextSaves = 1
        board.setDraft(personal, "Pay rent")
        board.finish(try XCTUnwrap(board.submit(personal)))
        XCTAssertNotNil(board.failure)
        XCTAssertNotNil(board.finish(try XCTUnwrap(board.submit(personal))))
        XCTAssertNil(board.failure, "the banner no longer says it failed")
    }

    func testLateFailureAfterLeavingListIsNotShownElsewhere() throws {
        let personal = Destination.list(id("Personal"))
        board.selection = personal
        board.failNextSaves = 1
        board.setDraft(personal, "Pay rent")
        let p = try XCTUnwrap(board.submit(personal))
        board.selection = .list(id("Work"))
        XCTAssertNil(board.finish(p))
        XCTAssertNil(board.failure, "not shown in Work")
        XCTAssertEqual(board.drafts[personal], "Pay rent", "the text waits in Personal")
    }

    func testNextColourCountsDeletedLists() throws {
        let a = try board.addList("A").get()
        XCTAssertEqual(a.colour, .yellow)
        board.deleteList(a.id)
        XCTAssertEqual(board.nextColour, .green, "no repeat after deletion")
    }

    /// Probe 2: list ids are not recycled, so old Undo and old confirmations cannot reach a new list.
    func testOldUndoAndConfirmationCannotReachReplacementList() throws {
        let home = id("Home")
        let offer = board.delete(ref("Sort the toolbox"))!
        XCTAssertTrue(board.deleteList(home))
        XCTAssertNil(board.deleted, "Undo goes with its list")
        let travel = try board.addList("Travel").get()
        XCTAssertNotEqual(travel.id, home)
        XCTAssertNil(board.undo(offer))
        XCTAssertFalse(board.deleteList(home), "replayed confirmation")
        XCTAssertNotNil(board.list(travel.id))
        XCTAssertEqual(board.count(.list(travel.id)), 0)
    }

    func testRepeatedCompletionCallbackDoesNotRestore() {
        let r = ref("Send the venue deposit")
        XCTAssertTrue(board.setDone(r, from: false))
        XCTAssertFalse(board.setDone(r, from: false), "second tap from the same row state")
        XCTAssertTrue(board.todo(r)!.done)
        XCTAssertEqual(board.visible(.smart(.completed)).first?.ref, r, "newest completion first")
        XCTAssertTrue(board.setDone(r, from: true))
        XCTAssertTrue(board.visible(.smart(.today)).contains { $0.ref == r })
    }

    func testDetailClosesWhenTodoLeavesOpenList() {
        board.selection = .smart(.today)
        board.selectedTodo = ref("Review the rollout checklist")
        board.setDue(ref("Review the rollout checklist"), board.day(1))
        XCTAssertNil(board.selectedTodo, "day change out of Today")
        board.selection = .smart(.flagged)
        board.selectedTodo = ref("Book the return train")
        board.setFlag(ref("Book the return train"), false)
        XCTAssertNil(board.selectedTodo, "unflagged in Flagged")
        board.selection = .smart(.all)
        board.selectedTodo = ref("Sort the toolbox")
        board.selection = .list(id("Home"))
        XCTAssertNil(board.selectedTodo, "leaving the list")
    }

    func testListRules() throws {
        XCTAssertEqual(board.addList("work"), .failure(.duplicate))
        XCTAssertEqual(board.addList(String(repeating: "a", count: 61)), .failure(.tooLong))
        XCTAssertEqual(board.nextColour, .yellow)
        let chosen = try board.addList("Errands", colour: .red).get()
        XCTAssertEqual(chosen.colour, .red)
        board.setDraft(.list(id("Work")), "kept elsewhere")
        board.setDraft(.list(chosen.id), "goes")
        XCTAssertTrue(board.deleteList(chosen.id))
        XCTAssertEqual(board.selection, .smart(.all))
        XCTAssertNil(board.drafts[.list(chosen.id)])
        XCTAssertEqual(board.drafts[.list(id("Work"))], "kept elsewhere")
        XCTAssertTrue(board.deleteList(id("Personal")))
        XCTAssertTrue(board.deleteList(id("Work")))
        XCTAssertFalse(board.deleteList(id("Home")), "the last list stays")
    }

    func testAgentChangeDuringEditKeepsEditTarget() {
        let editing = ref("Review the rollout checklist")
        board.selection = .smart(.today)
        board.selectedTodo = editing
        board.agentComplete(ref("Send the venue deposit"))
        board.agentAdd("Agent todo 1")
        XCTAssertTrue(board.rename(editing, "Review the  checklist "))
        XCTAssertEqual(board.selectedTodo, editing)
        XCTAssertEqual(board.todo(editing)?.title, "Review the  checklist ", "typed spacing is kept")
        XCTAssertEqual(board.arrivals, 2)
        board.agentComplete(editing)
        XCTAssertNil(board.selectedTodo, "details close when an agent completes the open todo")
    }

    func testStaleAgentCompletionSparesReplacementWithSameTitle() {
        let original = ref("Sort the toolbox")
        board.delete(original)
        let replacement = add(.list(id("Home")), "Sort the toolbox")!
        XCTAssertFalse(board.agentComplete(original))
        XCTAssertFalse(board.todo(replacement)!.done)
    }

    func testBlankAndOverlongRenameRefused() {
        let r = ref("Sort the toolbox")
        XCTAssertFalse(board.rename(r, "   "))
        XCTAssertFalse(board.rename(r, String(repeating: "a", count: 501)))
        XCTAssertEqual(board.todo(r)?.title, "Sort the toolbox")
    }
}
