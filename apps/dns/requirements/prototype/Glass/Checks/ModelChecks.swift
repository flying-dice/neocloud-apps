// Model checks for the DNS #4 study. These exercise Model.swift rules and store transitions only;
// they are not interaction, rendering or accessibility evidence.
import Foundation

nonisolated(unsafe) var failures = 0
nonisolated(unsafe) var passes = 0
func check(_ ok: Bool, _ what: String, line: Int = #line) {
    if ok { passes += 1 } else { failures += 1; print("FAIL [\(line)] \(what)") }
}

@main @MainActor
struct ModelChecks {
    static func fast() -> LaunchOptions { var o = LaunchOptions(); o.latency = 0; o.refreshDelay = 0; return o }

    static func main() async {
        // Rules
        check(DnsRules.canonicalAddress("FD00:0:0::20") == "fd00::20", "IPv6 canonical")
        check(DnsRules.canonicalAddress("192.168.01.2") == nil, "leading zero refused")
        check(DnsRules.canonicalAddress("256.1.1.1") == nil, "octet > 255 refused")
        check(DnsRules.canonicalAddress("fe80::1%en0") == nil, "zone refused")
        check(DnsRules.addressIssue("fe80::1%en0") == "Leave out the zone after %.", "zone message")
        check(DnsRules.canonicalName("Plex.Home.") == "plex.home", "name canonical")
        check(DnsRules.nameIssue("192.168.1.2") == "That’s an address. Put it in Address.", "address typed as name")
        check(DnsRules.nameIssue("-bad.home") != nil, "leading hyphen")
        check(DnsRules.nameIssue(String(repeating: "a", count: 64) + ".home") == "At most 63 characters between dots.", "label limit")
        check(DnsRules.nameIssue(Array(repeating: "abcdefghi", count: 26).joined(separator: ".")) == "At most 253 characters.", "name limit")
        check(DnsRules.nameIssue("a..home") != nil, "empty label")
        check(DnsRules.portIssue("0") != nil && DnsRules.portIssue("65536") != nil && DnsRules.portIssue("5353") == nil, "port range")
        check(DnsRules.upstreamIssue("1.1.1.1, dns.google") == "Not an IP address: dns.google.", "upstream entry")
        check(DnsRules.upstreamIssue((1...9).map { "10.0.0.\($0)" }.joined(separator: " ")) != nil, "max 8 upstreams")
        check(DnsRules.upstreamList("1.1.1.1 1.1.1.1, 2606:4700:4700:0::1111") == ["1.1.1.1", "2606:4700:4700::1111"], "upstream dedupe")
        check(DnsRules.countText(Fixtures.populated) == "7 names · 10 addresses", "count separates names and addresses")
        check(DnsRules.matching(Fixtures.populated, "plex").count == 4, "search by name")
        check(DnsRules.matching(Fixtures.populated, "fd00::").count == 2, "search by address")
        check(DnsRules.matching(Fixtures.populated, "*.lab").count == 1, "search wildcard")

        // Load, select, duplicate, correct without retyping
        let s = DnsStore(options: fast())
        await s.load()
        check(s.phase == .loaded && s.records.count == 10, "loads fixture")
        check(s.records.prefix(3).map(\.address) == ["10.0.0.5", "192.168.1.40", "192.168.1.41"], "sorted by name")
        s.beginAdd()
        s.addDraft.name = "Plex.Home."; s.addDraft.address = "FD00::20"
        check(s.addDraft.canSubmit, "draft valid before submit")
        let dup = await s.submitAdd()
        check(!dup && s.addDraft.refusal?.field == .address && s.isAdding, "duplicate refused on address, sheet open")
        check(s.addDraft.name == "Plex.Home." && s.addDraft.address == "FD00::20", "typing kept after refusal")
        check(!s.addDraft.canSubmit, "Add disabled while refusal stands")
        s.addDraft.address = "fd00::21"; s.editDraft(.address)
        check(s.addDraft.refusal == nil && s.addDraft.canSubmit, "editing clears refusal")
        let ok = await s.submitAdd()
        check(ok && s.selection == "plex.home|fd00::21" && !s.isAdding && s.addDraft.isEmpty, "add selects saved record")

        // Search that hides the new record is cleared
        s.search = "nas"; s.beginAdd(); s.addDraft.name = "tv.home"; s.addDraft.address = "192.168.1.50"
        _ = await s.submitAdd()
        check(s.search.isEmpty && s.selection == "tv.home|192.168.1.50", "add clears hiding search")

        // Double submit guarded
        let g = DnsStore(options: { var o = fast(); o.latency = 0.05; return o }())
        await g.load(); g.addDraft.name = "x.home"; g.addDraft.address = "192.168.9.9"
        async let a1 = g.submitAdd(); async let a2 = g.submitAdd()
        let (s1, s2) = await (a1, a2)
        check([s1, s2].filter { $0 }.count == 1 && g.records.filter { $0.name == "x.home" }.count == 1, "double submit adds once")

        // Delete targets exact pair; Undo restores; double delete guarded
        let target = "plex.home|192.168.1.21"
        s.selection = target
        async let d1 = s.delete(target); async let d2 = s.delete(target)
        let (x1, x2) = await (d1, d2)
        check([x1, x2].filter { $0 }.count == 1, "delete runs once")
        check(!s.records.contains { $0.id == target } && s.records.filter { $0.name == "plex.home" }.count == 3, "only that address removed")
        check(s.selection == nil, "delete closes detail")
        if let n = s.notice { check(n.text == "Deleted plex.home at 192.168.1.21" && n.canUndo, "notice names pair"); await s.undo(n) }
        else { check(false, "delete notice present") }
        check(s.records.contains { $0.id == target } && s.selection == target, "undo restores and reselects")

        // Independent settings drafts
        s.port.text = "5353"; s.upstream.text = "1.1.1.1, 8.8.8.8"
        s.upstream.revert()
        check(s.port.isDirty && !s.upstream.isDirty, "revert one keeps the other")
        s.upstream.text = "8.8.8.8"
        await s.savePort()
        check(s.port.saved == "5353" && !s.port.isDirty && s.upstream.isDirty && s.upstream.text == "8.8.8.8", "save one keeps other draft")
        s.port.text = "99999"; await s.savePort()
        check(s.port.saved == "5353", "invalid port not saved")

        // Refresh: external removal of the selected record, stale snapshot ignored, selection kept otherwise
        var o = fast(); o.externalRemove = "plex.home|fd00::20"; o.externalAdd = "agent.home|192.168.1.77"; o.staleFirst = true
        let r = DnsStore(options: o); await r.load()
        r.selection = "nas.home|fd00::10"; r.addDraft.name = "kept.home"; r.port.text = "54"
        await r.refresh()
        check(r.records.contains { $0.id == "agent.home|192.168.1.77" }, "external add shown")
        check(!r.records.contains { $0.id == "plex.home|fd00::20" }, "stale snapshot ignored (removal stays)")
        check(r.selection == "nas.home|fd00::10" && r.addDraft.name == "kept.home" && r.port.text == "54", "selection and drafts preserved")
        let r2 = DnsStore(options: { var p = fast(); p.externalRemove = "plex.home|fd00::20"; return p }()); await r2.load()
        r2.selection = "plex.home|fd00::20"; await r2.refresh()
        check(r2.selection == nil && r2.notice?.text == "plex.home at fd00::20 was removed elsewhere", "selected removed elsewhere closes and says so")

        // Delete racing a removal elsewhere
        let r3 = DnsStore(options: { var p = fast(); p.externalRemove = "nas.home|fd00::10"; p.latency = 0.1; return p }()); await r3.load()
        async let del = r3.delete("nas.home|fd00::10"); await r3.refresh()
        let delOK = await del
        check(!delOK && r3.notice?.canUndo != true, "delete of record already removed offers no Undo")

        // Failure and recovery
        let f = DnsStore(options: { var p = fast(); p.fixture = "failed"; return p }()); await f.load()
        if case .failed = f.phase { check(true, "failed state") } else { check(false, "failed state") }
        await f.retry(); check(f.phase == .loaded && f.records.count == 10, "retry recovers")
        let e = DnsStore(options: { var p = fast(); p.fixture = "empty"; return p }()); await e.load()
        check(e.records.isEmpty && e.phase == .loaded, "empty fixture")

        // Refinement checks: natural order, empty upstream, NUL, undo across filter, undo kept, shared route
        check(DnsRules.sorted([DnsRecord(name: "host10.home", address: "192.0.2.10"), DnsRecord(name: "host2.home", address: "192.0.2.11")]).first?.name == "host2.home", "natural host order")
        check(DnsRules.upstreamIssue("") == nil && DnsRules.upstreamList("").isEmpty, "empty upstream allowed (story 007)")
        check(DnsRules.canonicalAddress("fd00::20\0xyz") == nil, "embedded NUL refused")
        let u = DnsStore(options: fast()); await u.load(); u.seedOnce()
        await u.delete("nas.home|fd00::10"); u.search = "plex"
        if let n = u.notice { await u.undo(n) } else { check(false, "undo notice present") }
        check(u.search.isEmpty && u.selection == "nas.home|fd00::10" && u.detailOpen, "undo reveals and reopens across filter")
        await u.delete("nas.home|fd00::10"); u.setLogging(true)
        check(u.notice?.canUndo == true && u.announcement?.text == "Logging preference on saved", "Undo kept, save announced")
        u.open("plex.home|fd00::20"); u.detailOpen = false; u.open("plex.home|fd00::20")
        check(u.detailOpen && u.selection == "plex.home|fd00::20", "reselect same row reopens")
        u.pane = .settings; u.seedOnce(); check(u.pane == .settings, "seed runs once")

        // Second review: external duplicate, second delete held by a live Undo, Undo of an already restored pair
        let a = "plex.home|192.168.1.20", b = "plex.home|fd00::20"
        let q1 = DnsStore(options: { var p = fast(); p.externalAdd = a; return p }()); await q1.load(); await q1.refresh()
        check(q1.records.filter { $0.id == a }.count == 1, "external duplicate ignored")
        let q2 = DnsStore(options: fast()); await q2.load()
        await q2.delete(a); let first = q2.notice!
        let second = await q2.delete(b)
        check(!second && !q2.canDelete, "second delete held while Undo is live")
        await q2.undo(first); check(q2.records.contains { $0.id == a } && q2.canDelete, "first Undo restores")
        let q3 = DnsStore(options: { var p = fast(); p.externalAdd = a; return p }()); await q3.load()
        await q3.delete(a); await q3.refresh()
        if let n = q3.notice { await q3.undo(n) } else { check(false, "restored-elsewhere notice present") }
        check(q3.records.filter { $0.id == a }.count == 1 && q3.selection == a, "Undo selects pair restored elsewhere once")

        // Draft captured at submit; later typing is neither mixed in nor erased, and no stale refusal leaks.
        let q4 = DnsStore(options: { var p = fast(); p.latency = 0.08; return p }()); await q4.load()
        q4.addDraft = AddDraft(name: "plex.home", address: "fd00::20")
        let t4 = Task { await q4.submitAdd() }
        await q4.sleep(0.02); q4.addDraft = AddDraft(name: "two.home", address: "192.168.1.6", subdomains: true)
        _ = await t4.value
        check(q4.addDraft.refusal == nil && q4.addDraft.name == "two.home", "stale refusal never reaches a changed draft")

        // Review #22993 and #22994: deletes held while Undo shows, launch Add actions consumed once.
        let q5 = DnsStore(options: fast()); await q5.load()
        await q5.delete(a)
        let originalUndo = q5.notice?.id
        // Exercise the original 7–8 second gap with the same clock that expires the notice.
        await q5.sleep(7.3)
        check(q5.undoIsLive && !q5.canDelete, "delete held in the last second of Undo")
        q5.setLogging(true)
        let lateDelete = await q5.delete(b)
        check(!lateDelete && q5.records.contains { $0.id == b }, "sibling deletion refused in the last second")
        check(originalUndo != nil && q5.notice?.id == originalUndo, "save and late delete keep the original Undo")
        q5.dismissNotice(); check(q5.canDelete, "delete available after Undo closes")
        var lo = fast(); lo.screen = "add"; lo.addName = "plex.home"; lo.addAddress = "fd00::20"; lo.addSubmit = true; lo.discard = true
        let q6 = DnsStore(options: lo); q6.seedOnce()
        check(q6.isAdding && q6.addDraft.name == "plex.home", "launch Add seeded")
        check(q6.consumeLaunchSubmit() && !q6.consumeLaunchSubmit(), "launch submit consumed once")
        check(q6.consumeLaunchDiscard() && !q6.consumeLaunchDiscard(), "launch discard consumed once")
        q6.discardAdd(); q6.seedOnce()
        check(!q6.isAdding && q6.addDraft.isEmpty, "seed never reopens Add")

        print("Model checks: \(passes) passed, \(failures) failed")
        exit(failures == 0 ? 0 : 1)
    }
}
