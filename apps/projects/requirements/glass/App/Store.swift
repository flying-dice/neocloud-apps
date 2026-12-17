import Foundation
import SwiftUI
import Observation

@Observable final class AppModel {
  var options: LaunchOptions
  var phase: Phase = .loading
  var projects: [Project] = []
  var selectedID: UUID?
  var tab: Tab = .board
  var pending: PendingMove?
  var notice: Notice?
  var lastMovedID: UUID?
  var drafts: [UUID: Draft] = [:]
  var editor: EditorSession?
  var closeQuestion: UUID?
  var confirmClose: Bool {
    get { closeQuestion != nil }
    set { if !newValue { closeQuestion = nil } }
  }
  var pendingDelete: PendingDelete?
  var openPageID: UUID?
  var openIssueID: UUID?
  var showAddIssue = false
  var showNewProject = false
  var drawerOpen = false
  var phoneProject = true
  var refusedOnce = false
  var after: (Double, @escaping () -> Void) -> Void = { d, f in DispatchQueue.main.asyncAfter(deadline: .now() + d, execute: f) }

  init(options: LaunchOptions = LaunchOptions()) { self.options = options }

  var selected: Project? { projects.first { $0.id == selectedID } }
  var isModal: Bool { editor != nil || pendingDelete != nil || showAddIssue || showNewProject || confirmClose }
  var visibleNotice: Notice? { notice?.projectID == selectedID ? notice : nil }

  func load() {
    if options.loading { phase = .loading; return }
    if options.unavailable { phase = .unavailable; return }
    if options.failed { phase = .failed; return }
    projects = options.empty ? [] : Fixtures.projects(long: options.long)
    selectedID = projects.first?.id
    phase = .ready
  }

  func retry() { options.failed = false; load() }

  func index(_ pid: UUID) -> Int? { projects.firstIndex { $0.id == pid } }
  func locate(_ pid: UUID, _ issueID: UUID) -> (Int, Int)? {
    guard let p = index(pid), let i = projects[p].issues.firstIndex(where: { $0.id == issueID }) else { return nil }
    return (p, i)
  }

  func say(_ pid: UUID, _ text: String, undo: UndoMove? = nil) {
    guard pid == selectedID else { return }
    notice = Notice(projectID: pid, text: text, undo: undo)
    AccessibilityNotification.Announcement(text).post()
  }

  func select(_ id: UUID) {
    drawerOpen = false; phoneProject = true
    guard id != selectedID else { return }
    selectedID = id; tab = .board; pendingDelete = nil; notice = nil; lastMovedID = nil; openPageID = nil; openIssueID = nil
  }


  func addIssue(title: String, kind: Kind, priority: Priority, status: Status) -> String? {
    let t = title.trimmingCharacters(in: .whitespacesAndNewlines)
    guard let pid = selectedID, let p = index(pid) else { return "Choose a project first." }
    if t.isEmpty { return "Add a title." }
    if t.count > Limits.issueTitle { return "Titles are at most \(Limits.issueTitle) characters." }
    let n = projects[p].next
    projects[p].next += 1
    let key = Issue.makeKey(prefix: projects[p].key, number: n)
    projects[p].issues.append(Issue(id: UUID(), n: n, key: key, title: t, kind: kind, priority: priority, status: status))
    say(pid, "Added \(key).")
    return nil
  }

  func beginMove(_ issueID: UUID, revision: Int, to: Status, in pid: UUID) {
    guard pending == nil, !isModal, pid == selectedID, case let (p, i)? = locate(pid, issueID) else { return }
    let issue = projects[p].issues[i]
    guard issue.revision == revision else { say(pid, "\(issue.key) changed. Try again."); return }
    guard issue.status != to else { return }
    let move = PendingMove(projectID: pid, issueID: issueID, key: issue.key, revision: revision, to: to)
    pending = move
    notice = nil
    if options.incoming { after(options.delay / 2) { [weak self] in self?.agentMove(issueID, to: .done, in: pid) } }
    after(options.delay) { [weak self] in self?.commit(move) }
  }

  func agentMove(_ issueID: UUID, to: Status, in pid: UUID) {
    guard case let (p, i)? = locate(pid, issueID) else { return }
    projects[p].issues[i].status = to
    projects[p].issues[i].revision += 1
  }

  func commit(_ move: PendingMove) {
    guard pending?.op == move.op else { return }
    pending = nil
    guard case let (p, i)? = locate(move.projectID, move.issueID) else { say(move.projectID, "\(move.key) is gone."); return }
    let issue = projects[p].issues[i]
    guard issue.revision == move.revision else {
      say(move.projectID, "An agent moved \(move.key) to \(issue.status.title) first.")
      return
    }
    projects[p].issues[i].status = move.to
    projects[p].issues[i].revision += 1
    if move.projectID == selectedID { lastMovedID = issue.id }
    let u = UndoMove(projectID: move.projectID, issueID: issue.id, key: issue.key, from: issue.status, to: move.to, revision: issue.revision + 1)
    say(move.projectID, "Moved \(move.key) to \(move.to.title).", undo: u)
  }

  func undo(_ u: UndoMove) {
    guard pending == nil, notice?.undo?.op == u.op else { return }
    notice = nil
    if lastMovedID == u.issueID { lastMovedID = nil }
    guard case let (p, i)? = locate(u.projectID, u.issueID), projects[p].issues[i].revision == u.revision else {
      say(u.projectID, "\(u.key) changed, so Undo wasn't applied."); return
    }
    projects[p].issues[i].status = u.from
    projects[p].issues[i].revision += 1
    say(u.projectID, "Moved \(u.key) back to \(u.from.title).")
  }


  func newProject(name: String, key: String) -> String? {
    let n = name.trimmingCharacters(in: .whitespacesAndNewlines)
    let k = key.trimmingCharacters(in: .whitespaces).uppercased()
    if n.isEmpty { return "Add a name." }
    if n.count > Limits.projectName { return "Names are at most \(Limits.projectName) characters." }
    if !validProjectKey(k) { return "Keys are 2–5 letters or digits and start with a letter." }
    if projects.contains(where: { $0.key == k }) { return "\(k) is already used." }
    let pr = Project(id: UUID(), name: n, key: k, hue: Hue.allCases[projects.count % Hue.allCases.count], symbol: "folder.fill", issues: [], pages: [], next: 1)
    projects.append(pr)
    select(pr.id)
    phase = .ready
    return nil
  }
}
