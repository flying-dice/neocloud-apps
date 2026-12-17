import Foundation

enum Status: String, CaseIterable, Identifiable {
  case todo, doing, done
  var id: String { rawValue }
  var title: String { switch self { case .todo: "To Do"; case .doing: "In Progress"; case .done: "Done" } }
  var symbol: String { switch self { case .todo: "circle"; case .doing: "circle.lefthalf.filled"; case .done: "checkmark.circle.fill" } }
}

enum Priority: String, CaseIterable, Identifiable {
  case high, medium, low
  var id: String { rawValue }
  var title: String { rawValue.capitalized }
  var rank: Int { Priority.allCases.firstIndex(of: self)! }
  var symbol: String { switch self { case .high: "arrow.up"; case .medium: "minus"; case .low: "arrow.down" } }
}

enum Kind: String, CaseIterable, Identifiable {
  case task, bug, story
  var id: String { rawValue }
  var title: String { rawValue.capitalized }
  var symbol: String { switch self { case .task: "checkmark.square"; case .bug: "ladybug"; case .story: "book" } }
}

enum Hue: String, CaseIterable { case blue, purple, orange, green, pink, teal, indigo, red }

struct Issue: Identifiable, Equatable {
  let id: UUID
  let n: Int
  let key: String
  var title: String
  var kind: Kind
  var priority: Priority
  var status: Status
  var revision = 0
  static func makeKey(prefix: String, number: Int) -> String { String(format: "%@-%02d", prefix, number) }
  var spoken: String { "\(key), \(title), \(kind.title), \(priority.title) priority, \(status.title)" }
}

struct Page: Identifiable, Equatable {
  let id: UUID
  var title: String
  var body: String
  var parent: UUID?
  var revision = 0
}

struct Project: Identifiable, Equatable {
  let id: UUID
  var name: String
  var key: String
  var hue: Hue
  var symbol: String
  var issues: [Issue]
  var pages: [Page]
  var next: Int
  var open: Int { issues.filter { $0.status != .done }.count }
  var done: Int { issues.filter { $0.status == .done }.count }
  var summary: String { "\(key) · \(open) open · \(done) done" }

  func lane(_ s: Status) -> [Issue] {
    issues.filter { $0.status == s }.sorted { ($0.priority.rank, $0.n) < ($1.priority.rank, $1.n) }
  }
  func children(of parent: UUID?) -> [Page] { pages.filter { $0.parent == parent } }
  func descendants(of id: UUID) -> [UUID] { children(of: id).flatMap { [$0.id] + descendants(of: $0.id) } }
  func deleteSet(_ id: UUID) -> [UUID: Int] {
    var out: [UUID: Int] = [:]
    for pid in [id] + descendants(of: id) { out[pid] = pages.first { $0.id == pid }?.revision }
    return out
  }
}

enum Phase: Equatable { case loading, failed, unavailable, ready }
enum Tab: String, CaseIterable, Identifiable { case board = "Board", issues = "Issues", pages = "Pages"; var id: String { rawValue } }

enum Limits {
  static let issueTitle = 200, pageTitle = 120, pageBody = 20_000, projectName = 60
}

struct LaunchOptions {
  var empty = false, failed = false, loading = false, unavailable = false, long = false
  var installed = false, refuse = false, incoming = false
  var width: CGFloat?, height: CGFloat?
  var delay: Double = 0.8

  init(_ args: [String] = ProcessInfo.processInfo.arguments) {
    func has(_ f: String) -> Bool { args.contains(f) }
    empty = has("-empty"); failed = has("-failed"); loading = has("-loading"); unavailable = has("-unavailable")
    long = has("-long"); installed = has("-installed"); refuse = has("-refuse"); incoming = has("-incoming")
    if has("-slow") { delay = 5 }
    func num(_ f: String) -> CGFloat? {
      guard let i = args.firstIndex(of: f), i + 1 < args.count, let d = Double(args[i + 1]) else { return nil }
      return CGFloat(d)
    }
    width = num("-width"); height = num("-height")
  }
}

struct PendingMove: Equatable { let op = UUID(); let projectID: UUID; let issueID: UUID; let key: String; let revision: Int; let to: Status }
struct UndoMove: Equatable { let op = UUID(); let projectID: UUID; let issueID: UUID; let key: String; let from: Status; let to: Status; let revision: Int }
struct Notice: Equatable { let id = UUID(); let projectID: UUID; let text: String; var undo: UndoMove? }

struct PendingDelete: Identifiable, Equatable {
  let id = UUID()
  let projectID: UUID
  let pageID: UUID
  let title: String
  let affected: [UUID: Int]
  let keptDrafts: Int
  var underCount: Int { affected.count - 1 }
}

struct Draft: Equatable { var title: String; var body: String; let baseRevision: Int }

struct EditorSession: Identifiable, Equatable {
  let id = UUID()
  let projectID: UUID
  let pageID: UUID
  let parentID: UUID?
  let isNew: Bool
  let baseTitle: String
  let baseBody: String
  var draft: Draft
  var restored = false
  var saveOp: UUID?
  var error: String?
  var saving: Bool { saveOp != nil }
  var dirty: Bool { restored || draft.title != baseTitle || draft.body != baseBody }

  var problem: String? {
    let t = draft.title.trimmingCharacters(in: .whitespacesAndNewlines)
    if t.isEmpty { return "Add a title to save." }
    if t.count > Limits.pageTitle { return "Titles are at most \(Limits.pageTitle) characters." }
    if draft.body.count > Limits.pageBody { return "Pages are at most 20,000 characters." }
    if !dirty { return "No changes to save." }
    return nil
  }
}

func validProjectKey(_ k: String) -> Bool {
  guard (2...5).contains(k.count), let f = k.first, f.isASCII, f.isLetter else { return false }
  return k.allSatisfy { $0.isASCII && ($0.isUppercase || $0.isNumber) }
}
