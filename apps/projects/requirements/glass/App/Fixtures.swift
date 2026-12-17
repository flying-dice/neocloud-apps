import Foundation

enum Fixtures {
  static func projects(long: Bool = false) -> [Project] {
    func i(_ k: String, _ n: Int, _ t: String, _ kind: Kind, _ p: Priority, _ s: Status) -> Issue {
      Issue(id: UUID(), n: n, key: Issue.makeKey(prefix: k, number: n), title: t, kind: kind, priority: p, status: s)
    }
    var web = [
      i("WEB", 17, "Review first-run accessibility", .task, .high, .todo),
      i("WEB", 21, "Proof the release notes", .task, .medium, .todo),
      i("WEB", 23, "Update the support links", .task, .low, .todo),
      i("WEB", 12, "Refine keyboard navigation", .bug, .high, .doing),
      i("WEB", 19, "Capture mobile layouts", .task, .medium, .doing),
      i("WEB", 8, "Establish the page structure", .task, .medium, .done),
      i("WEB", 10, "Review the new navigation", .task, .low, .done),
    ]
    if long { web[0].title = "Review first-run accessibility on every onboarding screen at the largest text sizes" }
    let plan = UUID(), checklist = UUID()
    let pages = [
      Page(id: plan, title: "Launch plan", body: "Navigation ships first, then the content pages.", parent: nil),
      Page(id: checklist, title: "Launch checklist", body: "• Redirects tested\n• Support links updated\n• Release notes proofed", parent: plan),
      Page(id: UUID(), title: "Release notes draft", body: "We rebuilt navigation so every section is one tap away.", parent: checklist),
      Page(id: UUID(), title: "Content inventory", body: "Forty-two pages, eleven to retire.", parent: nil),
    ]
    return [
      Project(id: UUID(), name: long ? "Site refresh for the spring campaign and partner portal" : "Site refresh",
              key: "WEB", hue: .blue, symbol: "square.grid.2x2.fill", issues: web, pages: pages, next: 24),
      Project(id: UUID(), name: "Component library", key: "UI", hue: .purple, symbol: "shippingbox.fill",
              issues: [i("UI", 1, "Audit button sizes", .task, .high, .todo), i("UI", 2, "Document tokens", .story, .medium, .doing),
                       i("UI", 3, "Retire old icons", .task, .low, .todo)],
              pages: [Page(id: UUID(), title: "Overview", body: "Shared components and tokens.", parent: nil)], next: 4),
      Project(id: UUID(), name: "Onboarding", key: "ONB", hue: .orange, symbol: "person.crop.rectangle.fill",
              issues: [i("ONB", 1, "Draft welcome email", .task, .medium, .todo), i("ONB", 2, "Record walkthrough", .story, .medium, .doing)],
              pages: [], next: 3),
    ]
  }
}
