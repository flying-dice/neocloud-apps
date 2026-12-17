import Foundation

extension AppModel {
  func newPage(under parent: UUID?) {
    guard !isModal, let pid = selectedID else { return }
    editor = EditorSession(projectID: pid, pageID: UUID(), parentID: parent, isNew: true, baseTitle: "", baseBody: "",
                           draft: Draft(title: "", body: "", baseRevision: 0))
  }

  func edit(_ pageID: UUID) {
    guard !isModal, let pid = selectedID, let p = index(pid), let page = projects[p].pages.first(where: { $0.id == pageID }) else { return }
    let kept = drafts[pageID]
    editor = EditorSession(projectID: pid, pageID: pageID, parentID: page.parent, isNew: false, baseTitle: page.title, baseBody: page.body,
                           draft: kept ?? Draft(title: page.title, body: page.body, baseRevision: page.revision), restored: kept != nil)
  }

  func save() {
    guard var s = editor, !s.saving, s.problem == nil, !confirmClose else { return }
    let op = UUID()
    s.saveOp = op; s.error = nil; editor = s
    let refuse = options.refuse && !refusedOnce
    if refuse { refusedOnce = true }
    let sid = s.id
    after(options.delay) { [weak self] in self?.finishSave(session: sid, op: op, refused: refuse) }
  }

  func finishSave(session sid: UUID, op: UUID, refused: Bool) {
    guard var s = editor, s.id == sid, s.saveOp == op else { return }
    s.saveOp = nil
    func fail(_ m: String) { s.error = m; editor = s }
    if refused { return fail("Save refused: the node was busy. Your text is kept.") }
    guard let p = index(s.projectID) else { return fail("This project was deleted.") }
    let title = s.draft.title.trimmingCharacters(in: .whitespacesAndNewlines)
    if s.isNew {
      if let parent = s.parentID, !projects[p].pages.contains(where: { $0.id == parent }) { return fail("The page above this one was deleted.") }
      projects[p].pages.append(Page(id: s.pageID, title: title, body: s.draft.body, parent: s.parentID, revision: 1))
    } else {
      guard let i = projects[p].pages.firstIndex(where: { $0.id == s.pageID }) else { return fail("This page was deleted.") }
      guard projects[p].pages[i].revision == s.draft.baseRevision else { return fail("This page changed elsewhere. Your text is kept.") }
      projects[p].pages[i].title = title
      projects[p].pages[i].body = s.draft.body
      projects[p].pages[i].revision += 1
    }
    drafts[s.pageID] = nil
    editor = nil; confirmClose = false
    if s.projectID == selectedID && s.isNew { openPageID = s.pageID }
    say(s.projectID, "Saved.")
  }

  func requestClose() {
    guard var s = editor else { return }
    if s.saving { s.saveOp = nil; editor = s }
    if s.dirty { closeQuestion = UUID() } else { editor = nil }
  }

  func keepEditing(_ q: UUID) { if closeQuestion == q { closeQuestion = nil } }

  func discard(_ q: UUID) {
    guard closeQuestion == q, let s = editor else { return }
    drafts[s.pageID] = nil; confirmClose = false; editor = nil
  }

  func keepDraft(_ q: UUID) {
    guard closeQuestion == q, let s = editor, !s.isNew else { return }
    drafts[s.pageID] = s.draft; confirmClose = false; editor = nil
    say(s.projectID, "Draft kept.")
  }

  func requestDelete(_ pageID: UUID) {
    guard !isModal, let pid = selectedID, let p = index(pid), let page = projects[p].pages.first(where: { $0.id == pageID }) else { return }
    let affected = projects[p].deleteSet(pageID)
    pendingDelete = PendingDelete(projectID: pid, pageID: pageID, title: page.title, affected: affected,
                                  keptDrafts: affected.keys.filter { drafts[$0] != nil }.count)
  }

  func cancelDelete(_ id: UUID) { if pendingDelete?.id == id { pendingDelete = nil } }

  func confirmDelete(_ id: UUID) {
    guard let d = pendingDelete, d.id == id else { return }
    pendingDelete = nil
    guard d.projectID == selectedID, let p = index(d.projectID), projects[p].deleteSet(d.pageID) == d.affected,
          d.affected.keys.filter({ drafts[$0] != nil }).count == d.keptDrafts else {
      say(d.projectID, "Pages changed, so nothing was deleted."); return
    }
    let parent = projects[p].pages.first { $0.id == d.pageID }?.parent
    projects[p].pages.removeAll { d.affected[$0.id] != nil }
    for g in d.affected.keys { drafts[g] = nil }
    if let o = openPageID, d.affected[o] != nil, d.projectID == selectedID { openPageID = parent }
    say(d.projectID, "Deleted “\(d.title)”.")
  }

  func didLeave() { confirmClose = false; pendingDelete = nil }
}
