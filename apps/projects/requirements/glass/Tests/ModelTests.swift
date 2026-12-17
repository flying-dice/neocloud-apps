import XCTest
@testable import ProjectsStudy

final class ModelTests: XCTestCase {
  final class Clock { var jobs: [() -> Void] = []; func run() { let j = jobs; jobs = []; j.forEach { $0() } } }

  func make(_ args: [String] = []) -> (AppModel, Clock) {
    let m = AppModel(options: LaunchOptions(["app"] + args)); let c = Clock()
    m.after = { _, f in c.jobs.append(f) }
    m.load(); return (m, c)
  }
  func issue(_ m: AppModel, _ key: String, project: Int = 0) -> Issue { m.projects[project].issues.first { $0.key == key }! }
  func move(_ m: AppModel, _ key: String, _ to: Status) {
    let i = issue(m, key); m.beginMove(i.id, revision: i.revision, to: to, in: m.projects[0].id)
  }

  func testLaneOrderIsPriorityThenNumber() {
    let (m, _) = make()
    _ = m.addIssue(title: "Late high", kind: .bug, priority: .high, status: .todo)
    XCTAssertEqual(m.projects[0].lane(.todo).map(\.key), ["WEB-17", "WEB-24", "WEB-21", "WEB-23"])
  }

  func testStaleUndoAfterSecondMoveRejected() {
    let (m, c) = make()
    move(m, "WEB-17", .doing); c.run()
    let old = m.notice!.undo!
    move(m, "WEB-17", .done)
    XCTAssertNil(m.notice)
    m.undo(old); c.run()
    m.undo(old)
    XCTAssertEqual(issue(m, "WEB-17").status, .done)
    XCTAssertEqual(m.notice?.text, "Moved WEB-17 to Done.")
  }

  func testAddedIssueKeyIsPadded() {
    let (m, _) = make(); m.select(m.projects[1].id)
    XCTAssertNil(m.addIssue(title: "Tokens", kind: .task, priority: .medium, status: .todo))
    XCTAssertEqual(m.projects[1].issues.last?.key, "UI-04")
  }

  func testMoveAndUndo() {
    let (m, c) = make()
    move(m, "WEB-17", .done); c.run()
    XCTAssertEqual(issue(m, "WEB-17").status, .done)
    let u = m.notice!.undo!
    m.undo(u); XCTAssertEqual(issue(m, "WEB-17").status, .todo)
    XCTAssertEqual(m.notice?.text, "Moved WEB-17 back to To Do."); XCTAssertNil(m.notice?.undo)
    m.undo(u); XCTAssertEqual(issue(m, "WEB-17").revision, 2)
  }

  func testStaleDragRevisionRefused() {
    let (m, c) = make(); let i = issue(m, "WEB-21")
    m.agentMove(i.id, to: .doing, in: m.projects[0].id)
    m.beginMove(i.id, revision: i.revision, to: .done, in: m.projects[0].id); c.run()
    XCTAssertEqual(issue(m, "WEB-21").status, .doing); XCTAssertNil(m.pending)
  }


  func testReversedSelectionTiming() {
    let (m, c) = make()
    move(m, "WEB-21", .doing)
    m.select(m.projects[1].id); m.tab = .pages
    c.run()
    XCTAssertEqual(issue(m, "WEB-21").status, .doing)
    XCTAssertNil(m.visibleNotice)
    m.select(m.projects[0].id)
    XCTAssertEqual(m.tab, .board); XCTAssertNil(m.notice); XCTAssertNil(m.lastMovedID)
  }

  func testRefusedSaveKeepsTextThenRetries() {
    let (m, c) = make(["-refuse"]); let page = m.projects[0].pages[0]
    m.edit(page.id); m.editor?.draft.body = "New text"; m.save(); c.run()
    XCTAssertNotNil(m.editor?.error); XCTAssertEqual(m.editor?.draft.body, "New text")
    m.save(); c.run()
    XCTAssertNil(m.editor); XCTAssertEqual(m.projects[0].pages[0].body, "New text")
  }

  func testOldSuccessAfterReopenChangesNothing() {
    let (m, c) = make(); let page = m.projects[0].pages[0]
    m.edit(page.id); m.editor?.draft.body = "A"; m.save()
    m.requestClose(); m.discard(m.closeQuestion!)
    m.edit(page.id); let second = m.editor!.id
    c.run()
    XCTAssertEqual(m.projects[0].pages[0].body, page.body)
    XCTAssertEqual(m.editor?.id, second); XCTAssertFalse(m.editor!.saving)
  }

  func testOldRefusalAfterCancelIgnored() {
    let (m, c) = make(["-refuse"]); let page = m.projects[0].pages[0]
    m.edit(page.id); m.editor?.draft.body = "B"; m.save()
    m.requestClose(); m.keepEditing(m.closeQuestion!)
    c.run()
    XCTAssertNil(m.editor?.error); XCTAssertEqual(m.editor?.draft.body, "B")
  }


  func testCancelledNewPageLeavesNothing() {
    let (m, c) = make(); let count = m.projects[0].pages.count
    m.newPage(under: nil); m.editor?.draft.title = "Notes"; m.requestClose(); m.discard(m.closeQuestion!); c.run()
    XCTAssertEqual(m.projects[0].pages.count, count)
  }

  func testKeptDraftSurvivesSwitchAndHome() {
    let (m, _) = make(); let page = m.projects[0].pages[1]
    m.edit(page.id); m.editor?.draft.body = "half"; m.requestClose()
    let q = m.closeQuestion!
    m.didLeave(); XCTAssertFalse(m.confirmClose)
    m.keepDraft(q); XCTAssertNotNil(m.editor, "a withdrawn prompt can't act")
    m.requestClose(); m.keepDraft(q); XCTAssertNotNil(m.editor, "an old question can't act on a new one")
    m.keepDraft(m.closeQuestion!)
    m.select(m.projects[2].id); m.select(m.projects[0].id)
    m.edit(page.id); XCTAssertEqual(m.editor?.draft.body, "half"); XCTAssertTrue(m.editor!.restored)
  }

  func testDeleteSameTargetCancelAndReopen() {
    let (m, _) = make(); let root = m.projects[0].pages[0]
    m.requestDelete(root.id); let first = m.pendingDelete!.id
    m.cancelDelete(first); m.requestDelete(root.id); let second = m.pendingDelete!.id
    m.confirmDelete(first)
    XCTAssertEqual(m.projects[0].pages.count, 4); XCTAssertNotNil(m.pendingDelete)
    m.confirmDelete(second)
    XCTAssertEqual(m.projects[0].pages.count, 1)
  }

  func testDeleteInvalidatedByNewChildAndWarnsDrafts() {
    let (m, c) = make(); let root = m.projects[0].pages[0], child = m.projects[0].pages[1]
    m.edit(child.id); m.editor?.draft.body = "x"; m.requestClose(); m.keepDraft(m.closeQuestion!)
    m.requestDelete(root.id)
    XCTAssertEqual(m.pendingDelete?.keptDrafts, 1); XCTAssertEqual(m.pendingDelete?.underCount, 2)
    let d = m.pendingDelete!.id; m.pendingDelete = nil
    m.newPage(under: root.id); m.editor?.draft.title = "Late"; m.save(); c.run()
    m.requestDelete(root.id); m.projects[0].pages.append(Page(id: UUID(), title: "Agent", body: "", parent: root.id))
    m.confirmDelete(m.pendingDelete!.id); m.confirmDelete(d)
    XCTAssertEqual(m.projects[0].pages.count, 6)
  }

  func testOldCloseQuestionCannotDiscardReopened() {
    let (m, _) = make(); let page = m.projects[0].pages[0]
    m.edit(page.id); m.editor?.draft.body = "C"; m.requestClose()
    let old = m.closeQuestion!
    m.keepEditing(old); m.requestClose()
    m.discard(old)
    XCTAssertEqual(m.editor?.draft.body, "C"); XCTAssertTrue(m.confirmClose)
  }

  func testStaleMoveFromPreviousProjectRefused() {
    let (m, c) = make(["-incoming"]); let i = issue(m, "WEB-17")
    m.select(m.projects[1].id)
    m.beginMove(i.id, revision: i.revision, to: .doing, in: m.projects[0].id)
    XCTAssertNil(m.pending)
    m.select(m.projects[0].id); move(m, "WEB-17", .doing); c.run()
    XCTAssertEqual(issue(m, "WEB-17").status, .done); XCTAssertNil(m.notice?.undo)
    XCTAssertEqual(m.notice?.text, "An agent moved WEB-17 to Done first.")
  }

  func testProjectKeys() {
    let (m, _) = make()
    XCTAssertNil(m.newProject(name: "Site two", key: "web2"))
    XCTAssertEqual(m.selected?.key, "WEB2"); XCTAssertEqual(m.tab, .board)
    XCTAssertNotNil(m.newProject(name: "X", key: "2WEB"))
    XCTAssertNotNil(m.newProject(name: "X", key: "ABCDEF"))
    XCTAssertNotNil(m.newProject(name: String(repeating: "n", count: 61), key: "LONG"))
  }
}
