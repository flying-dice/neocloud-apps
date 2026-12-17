import Foundation
import Observation

// MARK: - Launch keys

/// Launch keys stage fixture states: `--keys detail,slow,saveFail`.
struct LaunchKeys {
    let set: Set<String>
    init(_ arguments: [String] = ProcessInfo.processInfo.arguments) {
        var keys = Set<String>()
        if let i = arguments.firstIndex(of: "--keys"), i + 1 < arguments.count {
            keys = Set(arguments[i + 1].split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces).lowercased() })
        }
        set = keys
    }
    func has(_ key: String) -> Bool { set.contains(key.lowercased()) }
    static var selfTest: Bool { ProcessInfo.processInfo.arguments.contains("--selftest") }
}

// MARK: - Domain

enum RunState: String, CaseIterable, Identifiable {
    case running, restarting, paused, exited, created
    var id: String { rawValue }
    var label: String {
        switch self {
        case .running: "Running"
        case .restarting: "Restarting"
        case .paused: "Paused"
        case .exited: "Stopped"
        case .created: "Created"
        }
    }
    var symbol: String {
        switch self {
        case .running: "play.circle.fill"
        case .restarting: "arrow.clockwise.circle.fill"
        case .paused: "pause.circle.fill"
        case .exited: "stop.circle.fill"
        case .created: "circle.dashed"
        }
    }
}

struct ContainerSummary: Identifiable, Equatable, Hashable {
    let id: String          // opaque Docker id: the stable identity, never the name
    let name: String
    let image: String
    let state: RunState
}

struct Inspection: Equatable {
    let id: String
    let name: String
    let image: String
    let state: RunState
    let imageID: String
    let networkMode: String
    let restartPolicy: String
    let mountCount: Int
    let portCount: Int
}

enum ProviderError: Error, Equatable {
    case unavailable          // missing or inaccessible provider
    case failed(String)       // provider answered with an error
    case gone                 // container left the scope
}

/// Operations a provider reports. The qualified provider reports `list` and `inspect` only.
enum Operation: String, CaseIterable { case list, inspect, logs, start, stop, restart, create, connect, images, volumes, networks }

// MARK: - Deterministic fixture provider

@MainActor
final class FixtureProvider {
    let operations: Set<Operation> = [.list, .inspect]
    var listDelay: Duration = .milliseconds(250)
    var inspectDelay: Duration = .milliseconds(200)
    var unavailableReads = 0      // next N lists report unavailable
    var failingReads = 0          // next N lists fail
    var outageAfterFirst = false  // every list after the first reports unavailable
    var vanishOnRefresh = false   // lists after the first drop the long-named container
    var empty = false
    private(set) var listCount = 0
    private(set) var inspected: [String] = []

    static let longName = "workspace-preview-renderer-for-long-running-branch-builds-eu-west"
    static let seed: [ContainerSummary] = [
        .init(id: hex("3f9a1c"), name: "app-gateway", image: "caddy:2.9", state: .running),
        .init(id: hex("8b2e47"), name: "cache", image: "valkey:8.1", state: .running),
        .init(id: hex("c41d09"), name: "index-worker", image: "atlas-indexer:1.6", state: .restarting),
        .init(id: hex("5e7f20"), name: "metrics", image: "otel-collector:0.145", state: .paused),
        .init(id: hex("a0b3d8"), name: "notes-db", image: "postgres:17", state: .running),
        .init(id: hex("71c6ee"), name: "object-store", image: "minio:2026.10", state: .exited),
        .init(id: hex("e92b5a"), name: longName, image: "registry.node.internal/workspace/preview-renderer:2026.12.16-rc3", state: .created),
    ]

    static func hex(_ prefix: String) -> String {
        var out = prefix
        var x: UInt64 = prefix.utf8.reduce(1469598103934665603) { ($0 ^ UInt64($1)) &* 1099511628211 }
        while out.count < 64 { x = x &* 6364136223846793005 &+ 1442695040888963407; out += String(format: "%016llx", x) }
        return String(out.prefix(64))
    }
    static func id(named name: String) -> String { seed.first { $0.name == name }!.id }

    /// The outcome is decided when the request starts, as a real request would be, then delivered after the delay.
    func list() async throws -> [ContainerSummary] {
        listCount += 1
        let delay = listDelay
        var outcome: Result<[ContainerSummary], ProviderError>
        if unavailableReads > 0 { unavailableReads -= 1; outcome = .failure(.unavailable) }
        else if failingReads > 0 { failingReads -= 1; outcome = .failure(.failed("The provider answered 502 Bad Gateway.")) }
        else if outageAfterFirst && listCount > 1 { outcome = .failure(.unavailable) }
        else if empty { outcome = .success([]) }
        else if vanishOnRefresh && listCount > 1 { outcome = .success(Self.seed.filter { $0.name != Self.longName }) }
        else { outcome = .success(Self.seed) }
        try await Task.sleep(for: delay)
        return try outcome.get()
    }

    func inspect(_ id: String) async throws -> Inspection {
        inspected.append(id)
        let delay = inspectDelay
        let present = !(vanishOnRefresh && listCount > 1 && id == Self.id(named: Self.longName))
        try await Task.sleep(for: delay)
        guard present, let c = Self.seed.first(where: { $0.id == id }) else { throw ProviderError.gone }
        let n = c.name.count
        return Inspection(id: c.id, name: c.name, image: c.image, state: c.state,
                          imageID: "sha256:" + Self.hex("d" + c.id.prefix(5)),
                          networkMode: n % 2 == 0 ? "bridge" : "container:" + Self.hex("9e").prefix(12),
                          restartPolicy: c.state == .created ? "no" : "unless-stopped",
                          mountCount: n % 3, portCount: (n % 2) + 1)
    }
}

// MARK: - Image references (port of app/image_reference.luau)

enum ImageReference {
    static func normalised(_ value: String) -> String? {
        var path = value, tag = "latest"
        if let colon = value.lastIndex(of: ":") {
            let candidate = String(value[value.index(after: colon)...])
            if candidate.range(of: #"^[A-Za-z0-9_][A-Za-z0-9_.-]*$"#, options: .regularExpression) != nil {
                path = String(value[..<colon]); tag = candidate
            }
        }
        if path.isEmpty || path.count > 255 || tag.count > 128 { return nil }
        var registry = "docker.io"
        let parts = path.split(separator: "/", maxSplits: 1, omittingEmptySubsequences: false).map(String.init)
        if parts.count == 2, let first = parts.first,
           first == "localhost" || first.contains(".") || first.contains(":") || first != first.lowercased() {
            guard validRegistry(first) else { return nil }
            registry = first.lowercased() == "index.docker.io" ? "docker.io" : first.lowercased()
            path = parts[1]
        }
        guard validPath(path) else { return nil }
        if registry == "docker.io" && !path.contains("/") { path = "library/" + path }
        return registry + "/" + path + ":" + tag
    }

    private static func validPath(_ path: String) -> Bool {
        if path.isEmpty || path.hasPrefix("/") || path.hasSuffix("/") || path.contains("//") { return false }
        for component in path.split(separator: "/") {
            let n = String(component)
                .replacingOccurrences(of: #"-+"#, with: ".", options: .regularExpression)
                .replacingOccurrences(of: "__", with: ".")
                .replacingOccurrences(of: "_", with: ".")
            if n.range(of: #"^[a-z0-9][a-z0-9.]*$"#, options: .regularExpression) == nil || n.hasSuffix(".") || n.contains("..") { return false }
        }
        return true
    }

    private static func validRegistry(_ host: String) -> Bool {
        if host.hasPrefix("[") { return host.range(of: #"^\[[0-9A-Fa-f:]+\](:\d+)?$"#, options: .regularExpression) != nil && host.contains(":") }
        let domain = host.range(of: #":\d+$"#, options: .regularExpression).map { String(host[..<$0.lowerBound]) } ?? host
        if domain.isEmpty || domain.hasPrefix(".") || domain.hasSuffix(".") || domain.contains("..") { return false }
        return domain.split(separator: ".").allSatisfy {
            String($0).range(of: #"^[A-Za-z0-9][A-Za-z0-9-]*$"#, options: .regularExpression) != nil && !$0.hasSuffix("-")
        }
    }
}

// MARK: - Recipes (the app's own data; Docker images are never touched)

struct Recipe: Identifiable, Equatable {
    let id: UUID
    var name: String
    var dockerfile: String
}

struct RecipeDraft: Identifiable, Equatable {
    let id = UUID()           // the editing session; a reopened editor is a new session
    var originalID: UUID?
    var name = ""
    var dockerfile = ""
    var baselineName = ""
    var baselineDockerfile = ""
    var isDirty: Bool { name != baselineName || dockerfile != baselineDockerfile }
}

enum RecipeNameIssue: Equatable { case invalid, duplicate }

/// One removal question. `token` is unique per prompt, so a stale or replayed answer can't consume a newer one.
struct PendingRemoval: Identifiable, Equatable {
    let token = UUID()
    let id: UUID
    let name: String
    let dockerfile: String
}

@MainActor
final class RecipeStore {
    var failNextSave = false
    var saveDelay: Duration = .milliseconds(250)

    static func nameIssue(_ name: String, among recipes: [Recipe], excluding id: UUID?) -> RecipeNameIssue? {
        let trimmed = name.trimmingCharacters(in: .whitespaces)
        if trimmed.isEmpty { return nil } // blank only keeps Save unavailable
        guard let key = ImageReference.normalised(trimmed) else { return .invalid }
        if recipes.contains(where: { $0.id != id && ImageReference.normalised($0.name) == key }) { return .duplicate }
        return nil
    }

    func save(_ recipe: Recipe, isNew: Bool, into recipes: [Recipe]) async throws -> [Recipe] {
        let fail = failNextSave
        failNextSave = false
        try await Task.sleep(for: saveDelay)
        if fail { throw ProviderError.failed("The recipe wasn't saved: NeoCloud SQL timed out. Your draft is kept.") }
        var next = recipes
        if let i = next.firstIndex(where: { $0.id == recipe.id }) { next[i] = recipe }
        else if isNew { next.append(recipe) }
        else { throw ProviderError.failed("This recipe was removed while you edited it. Your draft is kept.") }
        if RecipeStore.nameIssue(recipe.name, among: next, excluding: recipe.id) == .duplicate {
            throw ProviderError.failed("A recipe already uses this image name.")
        }
        return next
    }
}

// MARK: - Window model

enum Place: String, Hashable, CaseIterable, Identifiable {
    case containers, images, volumes, networks, recipes
    var id: String { rawValue }
    var title: String {
        switch self {
        case .containers: "All Containers"
        case .images: "Images"
        case .volumes: "Volumes"
        case .networks: "Networks"
        case .recipes: "Recipes"
        }
    }
    var symbol: String {
        switch self {
        case .containers: "shippingbox"
        case .images: "square.stack.3d.up"
        case .volumes: "externaldrive"
        case .networks: "point.3.connected.trianglepath.dotted"
        case .recipes: "doc.text"
        }
    }
    var isAvailable: Bool { self == .containers || self == .recipes }
}

enum LoadPhase: Equatable { case loading, loaded, unavailable, failed(String) }
enum InspectPhase: Equatable { case idle, loading, loaded(Inspection), failed(String) }

@MainActor
@Observable
final class ContainersModel {
    let provider: FixtureProvider
    let recipeStore: RecipeStore

    private(set) var place: Place = .containers
    var placesOpen = false                 // full-width places menu under 900 pt
    var phase: LoadPhase = .loading
    var containers: [ContainerSummary] = []
    private(set) var query = ""
    private(set) var stateFilter: RunState?
    private(set) var selection: String?
    private(set) var inspect: InspectPhase = .idle
    var notice: String?                    // "<name> is no longer in this scope."
    private(set) var isRefreshing = false

    var recipes: [Recipe] = [
        Recipe(id: UUID(uuidString: "00000000-0000-0000-0000-000000000001")!, name: "tools:1", dockerfile: "FROM alpine:3.21\nRUN apk add curl jq"),
        Recipe(id: UUID(uuidString: "00000000-0000-0000-0000-000000000002")!, name: "workspace/preview-renderer:dev", dockerfile: "FROM node:24-slim\nCOPY . /app"),
    ]
    private(set) var recipeQuery = ""
    private(set) var recipeSelection: UUID?
    var draft: RecipeDraft?
    var saveError: String?
    private(set) var isSaving = false
    /// The active removal question (identity) and whether its alert shows (presentation), kept apart
    /// because SwiftUI clears the alert binding before running the chosen action.
    private(set) var pendingRemoval: PendingRemoval?
    var removalAlertShown = false

    private var listGeneration = 0
    private var inspectGeneration = 0
    private var loadTask: Task<Void, Never>?

    init(provider: FixtureProvider? = nil, recipeStore: RecipeStore? = nil) {
        self.provider = provider ?? FixtureProvider()
        self.recipeStore = recipeStore ?? RecipeStore()
    }

    // MARK: Places

    func choose(_ newPlace: Place) {
        placesOpen = false
        guard newPlace != place else { return }
        place = newPlace
        clearSelection()
        notice = nil
        recipeSelection = nil
        invalidateRemoval()
    }

    func didLeaveForeground() { invalidateRemoval() }

    // MARK: Inventory

    var filtered: [ContainerSummary] {
        let q = query.trimmingCharacters(in: .whitespaces)
        return containers.filter { c in
            (stateFilter == nil || c.state == stateFilter) &&
            (q.isEmpty || c.name.localizedCaseInsensitiveContains(q) || c.image.localizedCaseInsensitiveContains(q))
        }
    }
    var runningCount: Int { containers.filter { $0.state == .running }.count }
    var selected: ContainerSummary? { containers.first { $0.id == selection } }

    func setQuery(_ value: String) { query = String(value.prefix(200)); dropHiddenSelection() }
    func setFilter(_ value: RunState?) { stateFilter = value; dropHiddenSelection() }

    private func dropHiddenSelection() {
        if let id = selection, !filtered.contains(where: { $0.id == id }) { clearSelection() }
    }

    private func clearSelection() {
        selection = nil
        inspect = .idle
        inspectGeneration += 1
        loadTask?.cancel()
        loadTask = nil
    }

    /// Lists the scope. A newer refresh wins; an older completion is dropped.
    func refresh() async {
        listGeneration += 1
        let generation = listGeneration
        isRefreshing = true
        if containers.isEmpty { phase = .loading }
        do {
            let list = try await provider.list()
            guard generation == listGeneration else { return }
            isRefreshing = false
            let previousName = containers.first { $0.id == selection }?.name ?? inspectedName
            containers = list
            phase = .loaded
            if let id = selection {
                if list.contains(where: { $0.id == id }) {
                    startLoad(id)
                } else {
                    let name = previousName ?? "The selected container"
                    clearSelection()
                    notice = "\(name) is no longer in this scope."
                }
            }
        } catch {
            guard generation == listGeneration else { return }
            isRefreshing = false
            containers = []
            clearSelection()
            switch error as? ProviderError {
            case .unavailable?: phase = .unavailable
            case .failed(let message)?: phase = .failed(message)
            default: phase = .failed("The provider changed while reading.")
            }
        }
    }

    private var inspectedName: String? {
        if case .loaded(let i) = inspect { return i.name }
        return nil
    }

    func select(_ id: String?) {
        guard id != selection else { return }
        clearSelection()
        notice = nil
        guard let id, filtered.contains(where: { $0.id == id }) else { return }
        selection = id
        startLoad(id)
    }

    private func startLoad(_ id: String) {
        loadTask?.cancel()
        loadTask = Task { [weak self] in await self?.load(id) }
    }

    func load(_ id: String) async {
        guard selection == id, !Task.isCancelled else { return }
        inspectGeneration += 1
        let generation = inspectGeneration
        if case .loaded(let i) = inspect, i.id == id {} else { inspect = .loading }
        do {
            let result = try await provider.inspect(id)
            guard generation == inspectGeneration, selection == id else { return }
            inspect = .loaded(result)
        } catch {
            guard generation == inspectGeneration, selection == id else { return }
            inspect = .failed(error as? ProviderError == .gone
                              ? "This container left the scope. Refresh to update the list."
                              : "Inspection couldn't be read. Try again.")
        }
    }

    // MARK: Recipes

    var filteredRecipes: [Recipe] {
        let q = recipeQuery.trimmingCharacters(in: .whitespaces)
        return q.isEmpty ? recipes : recipes.filter { $0.name.localizedCaseInsensitiveContains(q) }
    }

    func setRecipeQuery(_ value: String) {
        recipeQuery = String(value.prefix(200))
        invalidateRemoval()
        if let id = recipeSelection, !filteredRecipes.contains(where: { $0.id == id }) { recipeSelection = nil }
    }

    func selectRecipe(_ id: UUID?) {
        guard id != recipeSelection else { return }
        invalidateRemoval()
        guard let id, filteredRecipes.contains(where: { $0.id == id }) else { recipeSelection = nil; return }
        recipeSelection = id
    }

    func beginNewRecipe() {
        guard draft == nil else { return }
        invalidateRemoval()
        saveError = nil
        draft = RecipeDraft()
    }
    func beginEdit(_ id: UUID) {
        guard draft == nil, let r = recipes.first(where: { $0.id == id }) else { return }
        invalidateRemoval()
        saveError = nil
        draft = RecipeDraft(originalID: r.id, name: r.name, dockerfile: r.dockerfile, baselineName: r.name, baselineDockerfile: r.dockerfile)
    }
    /// Closes the editor session `session` only: a late callback from an earlier editor can't close a
    /// reopened one. Refused while a save is in flight.
    func closeEditor(_ session: UUID) {
        guard !isSaving, draft?.id == session else { return }
        draft = nil
        saveError = nil
    }

    var draftIssue: RecipeNameIssue? {
        guard let draft else { return nil }
        return RecipeStore.nameIssue(draft.name, among: recipes, excluding: draft.originalID)
    }
    var canSave: Bool {
        guard let draft, !isSaving else { return false }
        return !draft.name.trimmingCharacters(in: .whitespaces).isEmpty
            && !draft.dockerfile.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && draftIssue == nil && draft.isDirty
    }

    /// Saves a snapshot of the draft. On failure the draft stays with the error. Text typed during
    /// the save stays in the editor; a closed or reopened editor is not touched.
    @discardableResult
    func saveDraft() async -> Bool {
        guard canSave, let snapshot = draft else { return false }
        isSaving = true
        saveError = nil
        let recipe = Recipe(id: snapshot.originalID ?? UUID(), name: snapshot.name.trimmingCharacters(in: .whitespaces), dockerfile: snapshot.dockerfile)
        defer { isSaving = false }
        do {
            recipes = try await recipeStore.save(recipe, isNew: snapshot.originalID == nil, into: recipes)
            guard var live = draft, live.id == snapshot.id else { return true }
            if live.name == snapshot.name && live.dockerfile == snapshot.dockerfile {
                draft = nil
                saveError = nil
                if !recipe.name.localizedCaseInsensitiveContains(recipeQuery.trimmingCharacters(in: .whitespaces)) && !recipeQuery.isEmpty {
                    recipeQuery = ""
                }
                recipeSelection = recipe.id
            } else {
                live.originalID = recipe.id
                live.baselineName = recipe.name
                live.baselineDockerfile = recipe.dockerfile
                draft = live
            }
            return true
        } catch {
            guard draft?.id == snapshot.id else { return false }
            if case .failed(let message)? = error as? ProviderError { saveError = message }
            else { saveError = "The recipe wasn't saved. Your draft is kept." }
            return false
        }
    }

    /// Asks about the selected, visible recipe, capturing its exact record. Refused with an editor open
    /// or a save in flight. A new question replaces any earlier one.
    func requestRemoval(_ id: UUID) {
        guard place == .recipes, recipeSelection == id, draft == nil, !isSaving,
              let r = filteredRecipes.first(where: { $0.id == id }) else { return }
        pendingRemoval = PendingRemoval(id: r.id, name: r.name, dockerfile: r.dockerfile)
        removalAlertShown = true
    }

    /// Answers Cancel for the question `token` only.
    func cancelRemoval(_ token: UUID) {
        guard pendingRemoval?.token == token else { return }
        invalidateRemoval()
    }

    /// SwiftUI clears the alert binding before running the chosen button. Withdraw the question only if
    /// no button consumed it by the next turn (dismissed by the system, backgrounded and so on).
    func removalAlertDismissed() {
        guard let token = pendingRemoval?.token else { return }
        Task { @MainActor [weak self] in
            await Task.yield()
            guard let self, !self.removalAlertShown else { return }
            self.cancelRemoval(token)
        }
    }

    private func invalidateRemoval() {
        pendingRemoval = nil
        removalAlertShown = false
    }

    /// Removes the recipe record only, and only for the active question about the exact record that
    /// is still selected and visible in Recipes, with no editor or save. Docker images stay.
    /// Stale, cancelled or replayed answers do nothing and leave a newer question alone.
    @discardableResult
    func confirmRemoval(_ removal: PendingRemoval) -> Bool {
        guard let active = pendingRemoval, active.token == removal.token else { return false }
        invalidateRemoval()
        guard place == .recipes, recipeSelection == removal.id, draft == nil, !isSaving,
              let r = filteredRecipes.first(where: { $0.id == removal.id }),
              r.name == removal.name, r.dockerfile == removal.dockerfile else { return false }
        recipes.removeAll { $0.id == removal.id }
        recipeSelection = nil
        return true
    }
}
// MARK: - End model
