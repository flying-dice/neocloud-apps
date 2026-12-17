import XCTest
@testable import ServicesStudy

@MainActor
final class ModelTests: XCTestCase {
    let base = FixtureProvider.base(long: false)

    private func loaded(compact: Bool = false) -> Store {
        let s = Store(flags: Flags()); s.compact = compact
        s.apply(.success(base), generation: s.beginRequest())
        return s
    }

    func testHonestCountsAndRunningIncludesStarting() {
        let c = Catalog.counts(base)
        XCTAssertEqual([c[.all], c[.running], c[.stopped], c[.failed], c[.auto]], [8, 4, 2, 1, 6])
    }

    func testSummaryWordingPerStory001() {
        XCTAssertEqual(Catalog.summary(base, filter: .all), "4 running of 8")
        XCTAssertEqual(Catalog.summary(base, filter: .failed), "1 service")
        XCTAssertEqual(Catalog.summary(base, filter: .stopped), "2 services")
        XCTAssertEqual(Catalog.summary([], filter: .all), "No services")
    }

    func testDescriptionOnlyQuery() {
        XCTAssertEqual(Catalog.visible(base, filter: .all, query: "BUILD", pinned: nil).map(\.name), ["cache-relay"])
    }

    func testNaturalOrderAndPinnedStaysListed() {
        XCTAssertEqual(Catalog.visible(base, filter: .stopped, query: "", pinned: "index-worker").map(\.name),
                       ["archive-sync", "index-worker", "preview-server"])
    }

    func testNoFabricatedDefinitionAndUnknownUnreadable() {
        let u = base.first { $0.state == .unknown }!
        XCTAssertFalse(u.readable); XCTAssertNil(u.summary); XCTAssertNil(u.auto)
    }

    func testManualRefreshMovesStartingToRunning() throws {
        let p = FixtureProvider(flags: Flags())
        XCTAssertEqual(try p.read(manual: false).first { $0.name == "cache-relay" }?.state, .starting)
        XCTAssertEqual(try p.read(manual: true).first { $0.name == "cache-relay" }?.state, .running)
    }

    func testGenerations() {
        var newer = base; newer[0].reason = "newest"
        // Older reply arrives before the newer one.
        let a = Store(flags: Flags())
        let a1 = a.beginRequest(), a2 = a.beginRequest()
        a.apply(.success(base), generation: a1)
        a.apply(.success(newer), generation: a2)
        XCTAssertEqual(a.services.first?.reason, "newest")
        // Reversed: newer first, then the older one and a duplicate of the newer generation.
        let b = Store(flags: Flags())
        let b1 = b.beginRequest(), b2 = b.beginRequest()
        b.apply(.success(newer), generation: b2)
        b.apply(.success(base), generation: b1)
        b.apply(.success(base), generation: b2)
        XCTAssertEqual(b.services.first?.reason, "newest")
    }

    func testDuplicateManualIgnoredAndManualSupersedesPoll() {
        let s = Store(flags: Flags())
        s.refresh(manual: false); let afterPoll = s.generation
        s.refresh(manual: true); XCTAssertEqual(s.generation, afterPoll + 1)
        s.refresh(manual: true); XCTAssertEqual(s.generation, afterPoll + 1)
        XCTAssertTrue(s.manualRefreshing)
    }

    func testPhoneHasNoPreselection() {
        XCTAssertNil(loaded(compact: true).selectedID)
        XCTAssertEqual(loaded().selectedID, "index-worker")
    }

    func testFilterPickAndSearchReleasePinAndCloseExcluded() {
        let s = loaded()                                    // index-worker, Failed
        s.choose(.all); XCTAssertEqual(s.pinned, "index-worker"); XCTAssertEqual(s.selectedID, "index-worker")   // still matches: repinned
        s.select("index-worker"); s.choose(.running); XCTAssertNil(s.selectedID)
        s.choose(.all); s.select("mail-queue"); s.query = "relay"
        XCTAssertNil(s.selectedID); XCTAssertNil(s.pinned)
        s.query = String(repeating: "x", count: 300); XCTAssertEqual(s.query.count, 200)
        s.query = ""; s.choose(.all); XCTAssertEqual(s.visible.count, 8)
    }

    func testExternalChangeKeepsOpenServiceListed() throws {
        let s = loaded(); s.choose(.failed); s.select("index-worker")
        s.deliverDetail(DetailReading(id: "index-worker", revision: 1), seq: s.detailSeq)
        XCTAssertTrue(s.detailCurrent)
        var changed = base
        let i = try XCTUnwrap(changed.firstIndex { $0.id == "index-worker" })
        changed[i].state = .running; changed[i].revision += 1
        s.apply(.success(changed), generation: s.beginRequest())
        XCTAssertEqual(s.visible.map(\.name), ["index-worker"])
        XCTAssertFalse(s.detailCurrent)                     // revision 1 reading is not shown for revision 2
    }

    func testFilterThenExternalChangeKeepsRepinnedService() throws {
        let s = loaded()                                    // index-worker open (wide default)
        s.choose(.failed)                                   // still matches: repinned without selecting again
        var changed = base
        let i = try XCTUnwrap(changed.firstIndex { $0.id == "index-worker" })
        changed[i].state = .running; changed[i].revision += 1
        s.apply(.success(changed), generation: s.beginRequest())
        XCTAssertEqual(s.visible.map(\.name), ["index-worker"])
    }

    func testQueryRepinsMatchingAndClosesNoLongerMatching() {
        let s = loaded()
        s.query = "search index"                            // index-worker's description
        XCTAssertEqual(s.pinned, "index-worker")
        s.query = "relay"
        XCTAssertNil(s.selectedID); XCTAssertNil(s.pinned)
    }

    func testDetailReloadsWhenIdChangesAtSameRevision() throws {
        let s = loaded()
        s.deliverDetail(DetailReading(id: "index-worker", revision: 1), seq: s.detailSeq)
        var bumped = base
        let iw = try XCTUnwrap(bumped.firstIndex { $0.id == "index-worker" })
        bumped[iw].revision = 2
        s.apply(.success(bumped), generation: s.beginRequest())
        s.deliverDetail(DetailReading(id: "index-worker", revision: 2), seq: s.detailSeq)   // A at rev 2 current
        s.select("mail-queue")                              // B at rev 1, reading pending
        let pending = s.detailSeq
        let mq = try XCTUnwrap(bumped.firstIndex { $0.id == "mail-queue" })
        bumped[mq].revision = 2                             // B now has the same revision as A's detail
        s.apply(.success(bumped), generation: s.beginRequest())
        XCTAssertGreaterThan(s.detailSeq, pending)          // a new read was requested for B rev 2
        s.deliverDetail(DetailReading(id: "mail-queue", revision: 1), seq: pending)
        XCTAssertFalse(s.detailCurrent)                     // the old pending rev 1 reading is rejected
        s.deliverDetail(DetailReading(id: "mail-queue", revision: 2), seq: s.detailSeq)
        XCTAssertTrue(s.detailCurrent)
    }

    func testDelayedDetailABA() {
        let s = loaded()
        s.select("archive-sync"); let a1 = s.detailSeq
        s.select("disk-watch")
        s.select("archive-sync"); let a2 = s.detailSeq
        s.deliverDetail(DetailReading(id: "archive-sync", revision: 1), seq: a1)
        XCTAssertNil(s.detail)
        s.deliverDetail(DetailReading(id: "archive-sync", revision: 1), seq: a2)
        XCTAssertTrue(s.detailCurrent)
    }

    func testRemovedThenSameNameIsDifferentService() throws {
        let p = FixtureProvider(flags: Flags(["-removed"]))
        _ = try p.read(manual: false)
        XCTAssertNil(try p.read(manual: true).first { $0.name == "index-worker" })
        XCTAssertEqual(try p.read(manual: true).first { $0.name == "index-worker" }?.id, "index-worker#2")

        let s = loaded()
        s.apply(.success(base.filter { $0.name != "index-worker" }), generation: s.beginRequest())
        XCTAssertEqual(s.removedName, "index-worker")
        let again = Service(id: "index-worker#2", revision: 1, name: "index-worker", summary: nil,
                            symbol: "magnifyingglass", state: .stopped, reason: "", auto: false)
        s.apply(.success(base.filter { $0.name != "index-worker" } + [again]), generation: s.beginRequest())
        XCTAssertEqual(s.removedName, "index-worker"); XCTAssertNil(s.selected)
    }

    func testStaleKeepsLastGoodIncludingEmpty() {
        let s = loaded()
        s.apply(.failure(ProviderError.failed("timeout")), generation: s.beginRequest())
        XCTAssertEqual(s.services.count, 8); XCTAssertEqual(s.staleReason, "timeout")
        let e = Store(flags: Flags())
        e.apply(.success([]), generation: e.beginRequest())
        e.apply(.failure(ProviderError.failed("timeout")), generation: e.beginRequest())
        XCTAssertEqual(e.phase, .ready); XCTAssertEqual(e.staleReason, "timeout")
        let f = Store(flags: Flags())
        f.apply(.failure(ProviderError.failed("timeout")), generation: f.beginRequest())
        XCTAssertEqual(f.phase, .failed("timeout"))
    }

    func testScriptedFlagsIgnorePolling() {
        let s = Store(flags: Flags(["-stale"]))
        s.refresh(manual: false); let g = s.generation
        s.apply(.success(base), generation: g)
        s.refresh(manual: false); XCTAssertEqual(s.generation, g)
    }
}
