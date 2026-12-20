// The rules of Projects, with no UI: projects, their issues and pages, the limits, and the operations agents call.
// The views (and the -selftest launch argument, SelfTest.swift) use only this. Sample data is at the end; the web UI's
// tests/spec/fixtures.js copies it in the API's shapes.
import Foundation

struct Fail: Error, Equatable { var message: String }
typealias Outcome<T> = Result<T, Fail>
extension Result where Failure == Fail {
    var message: String? { if case .failure(let fail) = self { return fail.message }; return nil }
}

enum Status: String, CaseIterable, Identifiable, Codable {
    case todo, doing, done
    var id: String { rawValue }
    var title: String { switch self { case .todo: "To Do"; case .doing: "In Progress"; case .done: "Done" } }
    /// The status as a mark: an empty circle, a half-filled one, a ticked one (never colour alone).
    var symbol: String { switch self { case .todo: "circle"; case .doing: "circle.lefthalf.filled"; case .done: "checkmark.circle.fill" } }
}

enum IssueType: String, CaseIterable, Identifiable, Codable {
    case task, bug, story
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
    var symbol: String { switch self { case .task: "checkmark.square"; case .bug: "ant"; case .story: "bookmark.fill" } }
}

enum Priority: String, CaseIterable, Identifiable, Codable {
    case low, medium, high
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
    var rank: Int { switch self { case .low: 0; case .medium: 1; case .high: 2 } }
    /// Reminders' priority marks: one, two or three exclamation marks before the title.
    var marks: String { String(repeating: "!", count: rank + 1) }
}

/// How a project's statuses are seen: one after another, or side by side as a board (Reminders' View as Columns).
enum IssueLayout: String, Codable { case list, columns }

struct Issue: Identifiable, Equatable {
    var n: Int
    var title: String
    var desc = ""
    var type = IssueType.task
    var priority = Priority.medium
    var status = Status.todo
    var updated: Date
    var id: Int { n }
}

struct Page: Identifiable, Equatable {
    var id: Int
    var parent: Int?
    var title: String
    var body: String
    var updated: Date
}

struct Project: Identifiable, Equatable {
    var key: String
    var name: String
    var colour: Int
    var issues: [Issue] = []
    var pages: [Page] = []
    var nextIssue = 1
    var nextPage = 1
    var view = IssueLayout.list
    var id: String { key }
    func key(of issue: Issue) -> String { "\(key)-\(issue.n)" }
    var colourName: String { Palette.names[colour % Palette.names.count] }
}

enum Palette { static let names = ["Blue", "Purple", "Orange", "Green", "Pink", "Teal", "Indigo", "Red"] }

enum Limits { static let name = 60, key = 5, issueTitle = 200, issueDesc = 5000, pageTitle = 120, pageBody = 20_000 }

func trimmed(_ text: String) -> String { text.trimmingCharacters(in: .whitespacesAndNewlines) }
func folded(_ text: String) -> String { trimmed(text).lowercased() }
/// Typing stops at a limit (decisions/003): the text is cut there rather than refused afterwards.
func capped(_ text: String, _ limit: Int) -> String { text.count > limit ? String(text.prefix(limit)) : text }

/// When something changed, as Notes and Reminders say it: "Just now", "12 min ago", "3 hr ago", "Yesterday", a weekday
/// within the week, then the date.
func ago(_ date: Date, now: Date = Store.clock()) -> String {
    let minutes = Int(now.timeIntervalSince(date) / 60)
    switch minutes {
    case ..<1: return "Just now"
    case 1..<60: return "\(minutes) min ago"
    case 60..<(24 * 60): return "\(minutes / 60) hr ago"
    case (24 * 60)..<(48 * 60): return "Yesterday"
    case (48 * 60)..<(7 * 24 * 60): return "\(minutes / (24 * 60)) days ago"
    default:
        let format = DateFormatter(); format.dateFormat = "d MMM yyyy"
        return format.string(from: date)
    }
}

/// A key suggested from a name: the initials of two or more words, else the first three letters or digits; always valid
/// or empty.
func suggestKey(_ name: String) -> String {
    let words = name.split(whereSeparator: { !$0.isLetter && !$0.isNumber }).map(String.init)
    var key = words.count >= 2 ? words.prefix(5).compactMap { $0.first.map(String.init) }.joined() : String((words.first ?? "").prefix(3))
    key = key.uppercased().filter { $0.isASCII && ($0.isLetter || $0.isNumber) }
    while let first = key.first, !first.isLetter { key.removeFirst() }
    return key.count >= 2 ? key : ""
}

func validKey(_ key: String) -> Bool { key.range(of: "^[A-Z][A-Z0-9]{1,4}$", options: .regularExpression) != nil }

struct Store: Equatable {
    var projects: [Project] = []
    /// Projects ever made: the colour rotation doesn't repeat early because of a delete.
    var made = 0
    /// The prototype's clock, fixed at launch so the sample times read the same in every capture.
    static var clock: () -> Date = { Date() }

    func index(of key: String) -> Int? { projects.firstIndex { $0.key == key } }
    func project(_ key: String?) -> Project? { key.flatMap(index(of:)).map { projects[$0] } }

    /// A project by name or key, ignoring case and spaces at the ends; an exact key wins over a name. Never guesses.
    func find(project ref: String) -> Outcome<Int> {
        let wanted = folded(ref)
        let byKey = projects.indices.filter { folded(projects[$0].key) == wanted }
        if byKey.count == 1 { return .success(byKey[0]) }
        let hits = projects.indices.filter { folded(projects[$0].name) == wanted }
        if hits.count > 1 { return .failure(Fail(message: "More than one project is called \(trimmed(ref)). Use its key.")) }
        guard let hit = hits.first else { return .failure(Fail(message: "There is no project called \(trimmed(ref)).")) }
        return .success(hit)
    }

    func find(issue key: String) -> (project: Int, issue: Int)? {
        let wanted = folded(key)
        for (p, project) in projects.enumerated() {
            if let i = project.issues.firstIndex(where: { folded(project.key(of: $0)) == wanted }) { return (p, i) }
        }
        return nil
    }

    // MARK: Projects

    func nameProblem(_ name: String) -> String? { trimmed(name).count > Limits.name ? "A name is at most \(Limits.name) characters." : nil }
    func keyProblem(_ key: String) -> String? {
        let key = key.uppercased()
        if key.isEmpty { return nil }
        if !validKey(key) { return "A key is two to five letters or digits, a letter first, like WEB." }
        if projects.contains(where: { $0.key == key }) { return "Another project has the key \(key)." }
        return nil
    }
    func canAddProject(name: String, key: String) -> Bool {
        !trimmed(name).isEmpty && nameProblem(name) == nil && !key.isEmpty && keyProblem(key) == nil
    }
    var nextColour: Int { made % Palette.names.count }

    @discardableResult mutating func addProject(name: String, key: String) -> Outcome<String> {
        guard canAddProject(name: name, key: key) else {
            return .failure(Fail(message: nameProblem(name) ?? keyProblem(key) ?? "A project needs a name and a key."))
        }
        let key = key.uppercased()
        projects.append(Project(key: key, name: trimmed(name), colour: nextColour))
        made += 1
        return .success(key)
    }
    mutating func deleteProject(_ key: String) { projects.removeAll { $0.key == key } }

    // MARK: Issues

    /// A status's issues: high priority to low, then the order they were made.
    func issues(_ project: Project, _ status: Status) -> [Issue] {
        project.issues.filter { $0.status == status }.sorted { ($0.priority.rank, $1.n) > ($1.priority.rank, $0.n) }
    }
    func open(_ project: Project) -> Int { project.issues.filter { $0.status != .done }.count }

    /// The person's quick add: the title only, a medium task in To Do with the next key. The title is cut at its limit
    /// as it is typed, so here it is only ever blank or within it.
    mutating func quickAdd(project p: Int, title: String) -> Outcome<String> {
        let title = trimmed(title)
        if title.isEmpty { return .failure(Fail(message: "An issue needs a title.")) }
        if title.count > Limits.issueTitle { return .failure(Fail(message: "A title is at most \(Limits.issueTitle) characters.")) }
        let n = projects[p].nextIssue
        projects[p].nextIssue += 1
        projects[p].issues.append(Issue(n: n, title: title, updated: Store.clock()))
        return .success("\(projects[p].key)-\(n)")
    }

    /// Changes only the fields given, and stamps the time only when something changed. A blank title is no change.
    @discardableResult
    mutating func update(_ key: String, title: String? = nil, desc: String? = nil, type: IssueType? = nil,
                         priority: Priority? = nil, status: Status? = nil) -> Outcome<Void> {
        guard let (p, i) = find(issue: key) else { return .failure(Fail(message: "There is no issue called \(key).")) }
        var issue = projects[p].issues[i]
        let before = issue
        if let title { let value = trimmed(title); if !value.isEmpty { issue.title = capped(value, Limits.issueTitle) } }
        if let desc { issue.desc = capped(desc, Limits.issueDesc) }
        if let type { issue.type = type }
        if let priority { issue.priority = priority }
        if let status { issue.status = status }
        if issue != before { issue.updated = Store.clock(); projects[p].issues[i] = issue }
        return .success(())
    }
    mutating func deleteIssue(_ key: String) { if let (p, i) = find(issue: key) { projects[p].issues.remove(at: i) } }

    // MARK: Pages

    /// Pages in tree order: each in the order made, followed by the pages under it, with how deep it sits.
    func tree(_ project: Project) -> [(page: Page, depth: Int)] {
        func walk(_ parent: Int?, _ depth: Int) -> [(page: Page, depth: Int)] {
            project.pages.filter { $0.parent == parent }.sorted { $0.id < $1.id }.flatMap { [(page: $0, depth: depth)] + walk($0.id, depth + 1) }
        }
        return walk(nil, 0)
    }
    func children(_ project: Project, of id: Int) -> [Page] { project.pages.filter { $0.parent == id }.sorted { $0.id < $1.id } }
    func descendants(_ project: Project, of id: Int) -> [Int] {
        project.pages.filter { $0.parent == id }.flatMap { [$0.id] + descendants(project, of: $0.id) }
    }
    func pageProblem(title: String, body: String) -> String? {
        if trimmed(title).isEmpty { return "A page needs a title." }
        if trimmed(title).count > Limits.pageTitle { return "A title is at most \(Limits.pageTitle) characters." }
        if body.count > Limits.pageBody { return "A page is at most \(Limits.pageBody.formatted()) characters." }
        return nil
    }
    @discardableResult mutating func addPage(project p: Int, title: String, parent: Int? = nil, body: String = "") -> Outcome<Int> {
        if let problem = pageProblem(title: title, body: body) { return .failure(Fail(message: problem)) }
        let id = projects[p].nextPage
        projects[p].nextPage += 1
        projects[p].pages.append(Page(id: id, parent: parent, title: trimmed(title), body: body, updated: Store.clock()))
        return .success(id)
    }
    mutating func savePage(project p: Int, id: Int, title: String, body: String) -> Outcome<Void> {
        if let problem = pageProblem(title: title, body: body) { return .failure(Fail(message: problem)) }
        guard let j = projects[p].pages.firstIndex(where: { $0.id == id }) else {
            return .failure(Fail(message: "This page was deleted elsewhere, so it can’t be saved. Copy your text before you leave."))
        }
        projects[p].pages[j].title = trimmed(title)
        projects[p].pages[j].body = body
        projects[p].pages[j].updated = Store.clock()
        return .success(())
    }
    /// Deletes a page and every page under it; returns how many went.
    @discardableResult mutating func deletePage(project p: Int, id: Int) -> Int {
        let gone = Set([id] + descendants(projects[p], of: id))
        projects[p].pages.removeAll { gone.contains($0.id) }
        return gone.count
    }

    // MARK: Search (story 007)

    struct Match: Identifiable, Equatable {
        enum Kind: Equatable { case issue(String), page(Int) }
        var project: String
        var kind: Kind
        var title: String
        var detail: String
        var id: String { switch kind { case .issue(let key): key; case .page(let id): "\(project)/\(id)" } }
    }
    /// Issues whose key or title, and pages whose title or first line, hold the query, ignoring case: issues first.
    func search(_ query: String) -> [Match] {
        let query = trimmed(query)
        guard !query.isEmpty else { return [] }
        let issues = projects.flatMap { project in
            project.issues.sorted { $0.n < $1.n }
                .filter { project.key(of: $0).localizedCaseInsensitiveContains(query) || $0.title.localizedCaseInsensitiveContains(query) }
                .map { Match(project: project.key, kind: .issue(project.key(of: $0)), title: $0.title,
                             detail: "\(project.key(of: $0)) · \($0.status.title) · \(project.name)") }
        }
        let pages = projects.flatMap { project in
            tree(project).map(\.page)
                .filter { $0.title.localizedCaseInsensitiveContains(query) || firstLine($0.body).localizedCaseInsensitiveContains(query) }
                .map { Match(project: project.key, kind: .page($0.id), title: $0.title, detail: "Page · \(project.name)") }
        }
        return issues + pages
    }
}

/// The start of a page's text, for its row: the first line that isn't a heading mark or blank, with Markdown marks gone.
func firstLine(_ body: String) -> String {
    let line = body.split(separator: "\n").map { trimmed(String($0)) }.first { !$0.isEmpty && !$0.hasPrefix("```") } ?? ""
    return line.replacingOccurrences(of: "#", with: "").replacingOccurrences(of: "**", with: "")
        .replacingOccurrences(of: "- ", with: "").trimmingCharacters(in: .whitespaces)
}

// MARK: - Agent operations (stories 016 to 020; designs/002-projects-api.md)

struct AgentIssue: Equatable { var key, title, description, type, priority, status: String }

extension Store {
    func agentIssue(_ project: Project, _ issue: Issue) -> AgentIssue {
        AgentIssue(key: project.key(of: issue), title: issue.title, description: issue.desc, type: issue.type.rawValue,
                   priority: issue.priority.rawValue, status: issue.status.rawValue)
    }
    func listIssues(project: String? = nil, status: String? = nil) -> Outcome<[AgentIssue]> {
        var picked = projects
        if let ref = project, !trimmed(ref).isEmpty {
            switch find(project: ref) { case .success(let p): picked = [projects[p]]; case .failure(let fail): return .failure(fail) }
        }
        var wanted: Status?
        if let status, !trimmed(status).isEmpty {
            guard let value = Status(rawValue: folded(status)) else { return .failure(Fail(message: "A status is todo, doing or done.")) }
            wanted = value
        }
        return .success(picked.flatMap { p in p.issues.sorted { $0.n < $1.n }.filter { wanted == nil || $0.status == wanted }.map { agentIssue(p, $0) } })
    }
    mutating func agentAddIssue(project: String, title: String, description: String = "", type: String? = nil, priority: String? = nil) -> Outcome<AgentIssue> {
        let p: Int
        switch find(project: project) { case .success(let i): p = i; case .failure(let fail): return .failure(fail) }
        let title = trimmed(title)
        if title.isEmpty { return .failure(Fail(message: "An issue needs a title.")) }
        var kind = IssueType.task, rank = Priority.medium
        if let type, !trimmed(type).isEmpty {
            guard let value = IssueType(rawValue: folded(type)) else { return .failure(Fail(message: "A type is task, bug or story.")) }
            kind = value
        }
        if let priority, !trimmed(priority).isEmpty {
            guard let value = Priority(rawValue: folded(priority)) else { return .failure(Fail(message: "A priority is low, medium or high.")) }
            rank = value
        }
        if title.count > Limits.issueTitle { return .failure(Fail(message: "A title is at most \(Limits.issueTitle) characters.")) }
        if description.count > Limits.issueDesc { return .failure(Fail(message: "A description is at most \(Limits.issueDesc.formatted()) characters.")) }
        let n = projects[p].nextIssue
        projects[p].nextIssue += 1
        let issue = Issue(n: n, title: title, desc: description, type: kind, priority: rank, status: .todo, updated: Store.clock())
        projects[p].issues.append(issue)
        return .success(agentIssue(projects[p], issue))
    }
    mutating func agentMove(key: String, status: String) -> Outcome<AgentIssue> {
        guard let (p, i) = find(issue: key) else { return .failure(Fail(message: "There is no issue called \(trimmed(key)).")) }
        guard let value = Status(rawValue: folded(status)) else { return .failure(Fail(message: "A status is todo, doing or done.")) }
        update(projects[p].key(of: projects[p].issues[i]), status: value)
        return .success(agentIssue(projects[p], projects[p].issues[i]))
    }
    func pages(named title: String, in project: Project) -> [Page] { project.pages.filter { folded($0.title) == folded(title) } }
    func readPage(project: String, title: String) -> Outcome<Page> {
        switch find(project: project) {
        case .failure(let fail): return .failure(fail)
        case .success(let p):
            let hits = pages(named: title, in: projects[p])
            if hits.count > 1 { return .failure(Fail(message: "More than one page is called \(trimmed(title)) in \(projects[p].name).")) }
            guard let hit = hits.first else { return .failure(Fail(message: "There is no page called \(trimmed(title)) in \(projects[p].name).")) }
            return .success(hit)
        }
    }
    /// Creates the page, or replaces the body of the one with that title; `created` says which.
    mutating func writePage(project: String, title: String, body: String, under: String? = nil) -> Outcome<Bool> {
        let p: Int
        switch find(project: project) { case .success(let i): p = i; case .failure(let fail): return .failure(fail) }
        if let problem = pageProblem(title: title, body: body) { return .failure(Fail(message: problem)) }
        let hits = pages(named: title, in: projects[p])
        if hits.count > 1 { return .failure(Fail(message: "More than one page is called \(trimmed(title)) in \(projects[p].name).")) }
        if let hit = hits.first { _ = savePage(project: p, id: hit.id, title: hit.title, body: body); return .success(false) }
        var parent: Int?
        if let under, !trimmed(under).isEmpty {
            let parents = pages(named: under, in: projects[p])
            if parents.count > 1 { return .failure(Fail(message: "More than one page is called \(trimmed(under)) in \(projects[p].name).")) }
            guard let found = parents.first else { return .failure(Fail(message: "There is no page called \(trimmed(under)) in \(projects[p].name).")) }
            parent = found.id
        }
        _ = addPage(project: p, title: title, parent: parent, body: body)
        return .success(true)
    }
}

// MARK: - Sample data

/// Three projects with issues in every status and a tree of pages, an empty project (Garden), and a project whose
/// names and texts are as long as the limits allow (The Quarterly…, LONGK). Times count back from launch.
func sampleStore(now: Date = Store.clock()) -> Store {
    var store = Store()
    func minutes(_ m: Int) -> Date { now.addingTimeInterval(TimeInterval(-60 * m)) }
    for (name, key) in [("Website", "WEB"), ("Mobile App", "APP"), ("Home Lab", "LAB")] { store.addProject(name: name, key: key) }
    func issue(_ key: String, _ title: String, _ status: Status, _ priority: Priority, _ type: IssueType, _ desc: String = "", ago m: Int) {
        let p = store.index(of: key)!
        _ = store.quickAdd(project: p, title: title)
        let i = store.projects[p].issues.count - 1
        store.projects[p].issues[i].desc = desc
        store.projects[p].issues[i].status = status
        store.projects[p].issues[i].priority = priority
        store.projects[p].issues[i].type = type
        store.projects[p].issues[i].updated = minutes(m)
    }
    issue("WEB", "Fix the footer links", .todo, .high, .bug, "The Privacy and Terms links in the footer both open the home page.", ago: 12)
    issue("WEB", "Write the pricing copy", .todo, .medium, .task, "Three tiers, one sentence each.", ago: 190)
    issue("WEB", "Choose a hero image", .todo, .low, .story, ago: 2900)
    issue("WEB", "Move the blog to the new template", .doing, .high, .story, "Keep the old addresses working.", ago: 45)
    issue("WEB", "Compress the team photos", .doing, .medium, .task, ago: 600)
    issue("WEB", "Set up analytics", .done, .medium, .task, ago: 4400)
    issue("WEB", "Register the domain", .done, .low, .task, ago: 9000)
    issue("APP", "Crash when opening settings offline", .todo, .high, .bug, ago: 70)
    issue("APP", "Dark mode for the onboarding screens", .doing, .medium, .story, ago: 300)
    issue("APP", "Update the app icon", .done, .low, .task, ago: 1700)
    issue("LAB", "Replace the failing disk in the NAS", .todo, .high, .task, ago: 5)
    func page(_ key: String, _ title: String, under: String? = nil, _ body: String, ago m: Int) {
        _ = store.writePage(project: key, title: title, body: body, under: under)
        let p = store.index(of: key)!
        let j = store.projects[p].pages.firstIndex { $0.title == title }!
        store.projects[p].pages[j].updated = minutes(m)
    }
    page("WEB", "Design", "The site should feel calm and quick. We use **two** typefaces and one accent colour.\n\n## Principles\n- Say less, and mean it\n- One action per screen\n- Keep the footer honest\n\nSee the pages under this one for the details.", ago: 25)
    page("WEB", "Colours", under: "Design", "The accent is a deep blue. Body text is near black.\n\n- Accent: blue\n- Surface: white\n- Danger: red", ago: 130)
    page("WEB", "Typography", under: "Design", "Headlines are semibold. Body text is 17 points.", ago: 3000)
    page("WEB", "Launch plan", "Soft launch on a Tuesday, then tell the newsletter.\n\n## Steps\n- Freeze the copy\n- Run the link checker\n- Switch the DNS\n\n```\ndig +short example.com\n```", ago: 800)
    page("WEB", "Notes", "Ideas to sort later.", ago: 7000)
    page("APP", "Release checklist", "Bump the version, archive, then upload.\n\n- Bump the version\n- Archive\n- Upload", ago: 400)
    store.addProject(name: "Garden", key: "GDN")
    store.addProject(name: Long.projectName, key: "LONGK")
    issue("LONGK", Long.issueTitle, .todo, .high, .bug, "Open the checkout, pick express shipping, then reload. The log shows \(Long.url) and then nothing. \(Long.unbroken)", ago: 30)
    issue("LONGK", "Short one", .todo, .medium, .task, ago: 60)
    issue("LONGK", Long.wordTitle, .doing, .medium, .task, ago: 90)
    issue("LONGK", "Done and dusted", .done, .low, .task, ago: 120)
    page("LONGK", Long.pageTitle, Long.pageBody, ago: 15)
    page("LONGK", Long.subpageTitle, under: Long.pageTitle, "Short body.", ago: 16)
    return store
}

/// Content as long as the limits allow, or wider than any screen: only the width is the problem.
enum Long {
    static let projectName = "The Quarterly Website Redesign And Migration Programme 2027"
    static let url = "https://example.com/docs/a/very/long/path/without/any/break/in/it/at/all/and/more/please"
    static let unbroken = String(repeating: "Unbroken", count: 12)
    static let issueTitle = "Intermittent failure when the checkout page loads https://example.com/shop/checkout/step-two/payment/confirm?session=abcdef0123456789 and the footer links disappear"
    static let wordTitle = String(repeating: "Unbroken", count: 12) + " title with no spaces in its first word"
    static let pageTitle = "Quarterly planning notes for the website redesign and the migration of the blog to the new template and hosting"
    static let subpageTitle = "Decisions about the footer, the cookie banner, the pricing page and the redirect map"
    static let code = "let result = try await client.send(request, retries: 3, timeout: .seconds(30), headers: [\"X-Trace\": traceID])"
    static let pageBody = "Read \(url) first.\n\n## A long unbroken line\n\(unbroken) ends here.\n\n```\n\(code)\n```\n\nThe code above keeps its line and scrolls inside its box; this text wraps."
}
