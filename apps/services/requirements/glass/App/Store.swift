import SwiftUI

enum Phase: Equatable {
    case loading, ready, noManager(String), failed(String)
}

enum Route: Hashable { case list, detail }

/// Window layout: one stack, two panes with a Filters drawer, or three panes.
enum Layout: Equatable { case stack, two, three }

/// The service identity and revision a detail reading belongs to.
struct DetailReading: Equatable {
    let id: String
    let revision: Int
}

@MainActor
final class Store: ObservableObject {
    @Published private(set) var services: [Service] = []
    @Published private(set) var phase: Phase = .loading
    @Published private(set) var staleReason: String?
    @Published private(set) var manualRefreshing = false   // only user refreshes show progress
    @Published private(set) var lastRead: Date?
    @Published private(set) var filter: Filter = .all
    @Published var query = "" {
        didSet {
            if query.count > Catalog.queryLimit { query = String(query.prefix(Catalog.queryLimit)) }
            if query != oldValue { reconcilePin() }
        }
    }
    @Published private(set) var selectedID: String?
    @Published private(set) var pinned: String?          // decision 009
    @Published private(set) var removedName: String?
    @Published private(set) var detail: DetailReading?
    @Published var path: [Route] = [.list]
    @Published var filtersOpen = false
    @Published var searchActive = false                  // survives layout changes
    var compact = false
    private(set) var layoutTransition = false
    private var transitionCleanup: Task<Void, Never>?

    let provider: FixtureProvider
    private(set) var generation = 0
    private var inFlight = false
    private(set) var detailSeq = 0
    private var selectedName = ""

    init(flags: Flags = .current) {
        provider = FixtureProvider(flags: flags)
        if flags.emptyFilter { filter = .failed }
    }

    var counts: [Filter: Int] { Catalog.counts(services) }
    var visible: [Service] { Catalog.visible(services, filter: filter, query: query, pinned: pinned) }
    var selected: Service? { services.first { $0.id == selectedID } }
    var summary: String { Catalog.summary(services, filter: filter) }
    /// The definition is shown only for the current revision of the open service.
    var detailCurrent: Bool { detail != nil && detail?.id == selected?.id && detail?.revision == selected?.revision }

    // MARK: Reading

    /// Automatic reads are silent and never overlap a read. A manual read supersedes a silent one
    /// but is ignored while another manual read is running.
    func refresh(manual: Bool) {
        if manual { guard !manualRefreshing else { return } } else {
            guard !inFlight, !provider.flags.scripted || generation == 0 else { return }
        }
        let gen = beginRequest(manual: manual)
        Task {
            if provider.flags.loading && gen == 1 { try? await Task.sleep(for: .seconds(3600)) }   // holds the first reply
            try? await Task.sleep(for: provider.delay)
            apply(Result { try provider.read(manual: manual) }, generation: gen)
        }
    }

    @discardableResult func beginRequest(manual: Bool = true) -> Int {
        generation += 1; inFlight = true
        if manual { manualRefreshing = true }
        return generation
    }

    func apply(_ result: Result<[Service], Error>, generation gen: Int) {
        guard inFlight, gen == generation else { return }   // earlier, reversed or duplicate reply
        inFlight = false; manualRefreshing = false
        switch result {
        case .success(let list):
            let first = phase != .ready
            services = list; phase = .ready; staleReason = nil; lastRead = .now
            reconcile(firstLoad: first)
        case .failure(ProviderError.noManager(let r)): phase = .noManager(r); services = []
        case .failure(let e):
            let r = (e as? ProviderError).flatMap { if case .failed(let r) = $0 { r } else { nil } } ?? e.localizedDescription
            if phase == .ready { staleReason = r } else { phase = .failed(r) }   // keep last good snapshot, even empty
        }
    }

    private func reconcile(firstLoad: Bool) {
        if firstLoad, !compact, selectedID == nil, services.contains(where: { $0.id == "index-worker" }) {
            select("index-worker"); return
        }
        guard let id = selectedID else { return }
        if let s = services.first(where: { $0.id == id }) {
            removedName = nil
            if detail?.id != s.id || detail?.revision != s.revision { loadDetail(s) }
        } else if removedName == nil {
            removedName = selectedName
        }
    }

    // MARK: Selection

    func select(_ id: String) {
        guard let s = services.first(where: { $0.id == id }) else { return }
        selectedID = id; selectedName = s.name; removedName = nil
        pinned = id
        loadDetail(s)
    }

    private func loadDetail(_ s: Service) {
        detailSeq += 1
        let seq = detailSeq, reading = DetailReading(id: s.id, revision: s.revision)
        Task {
            try? await Task.sleep(for: provider.flags.slow ? .seconds(2) : .milliseconds(200))
            deliverDetail(reading, seq: seq)
        }
    }

    /// Applied only for the latest request sequence, the open service and its current revision.
    func deliverDetail(_ reading: DetailReading, seq: Int) {
        guard seq == detailSeq, reading.id == selectedID,
              services.contains(where: { $0.id == reading.id && $0.revision == reading.revision }) else { return }
        detail = reading
    }

    /// Any explicit filter pick (even the same one) releases the pin and closes an excluded service.
    func choose(_ f: Filter) {
        filter = f
        filtersOpen = false
        reconcilePin()
        if compact { path = [.list] }
    }

    /// Drop the old exception, then close the open service if it no longer matches,
    /// or pin it again so a later reported change keeps it listed (009).
    private func reconcilePin() {
        pinned = nil
        guard let id = selectedID else { return }
        if visible.contains(where: { $0.id == id }) {
            pinned = id
        } else {
            selectedID = nil; detail = nil; removedName = nil
            if compact, path.last == .detail { path = [.list] }
        }
    }

    /// Layout change (either threshold): keep selection and query; never reopen the drawer;
    /// land on a sensible screen. `initial` is the first layout at launch, which is not a transition.
    func layoutChanged(_ l: Layout, initial: Bool) {
        compact = l == .stack
        filtersOpen = false
        if !initial {
            // A rebuilt search field loses focus during the transition; that loss is not the person's.
            // A newer transition cancels the older cleanup so it cannot end the newer window early.
            transitionCleanup?.cancel()
            layoutTransition = true
            transitionCleanup = Task {
                try? await Task.sleep(for: .milliseconds(600))
                if !Task.isCancelled { layoutTransition = false }
            }
        }
        if compact { path = selectedID != nil || removedName != nil ? [.list, .detail] : [.list] }
    }
}
