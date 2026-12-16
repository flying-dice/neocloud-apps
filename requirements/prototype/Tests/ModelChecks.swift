import XCTest
import SwiftUI
@testable import AppsGlass

/// Model checks only. They are not interaction evidence (touch, keyboard, focus, motion, rendering).
@MainActor
final class ModelChecks: XCTestCase {
    private func desktop(legacy: Bool = true) -> Desktop {
        let d = Desktop()
        d.store = nil
        d.registryDelay = .zero
        d.apps = Fixtures.registry(includingLegacy: legacy)
        d.catalog = .loaded
        return d
    }

    func testRegistryIsTheShippingFifteenInTitleOrder() {
        let titles = Fixtures.registry.map(\.title)
        XCTAssertEqual(titles, ["Agents", "Calculator", "Containers", "DNS", "Keychain", "Notebooks", "Notes", "Pages",
                                "Processes", "Projects", "Services", "Skills", "Telemetry", "Terminal", "Todos"])
        XCTAssertEqual(Fixtures.registry.first { $0.id == "calculator" }?.hex, 0xb85000)
        XCTAssertFalse(Fixtures.registry.contains { $0.frame == .legacy })
        let withLegacy = Fixtures.registry(includingLegacy: true)
        XCTAssertEqual(withLegacy.count, 16)
        XCTAssertEqual(withLegacy.map(\.title), withLegacy.map(\.title).sorted { $0.localizedStandardCompare($1) == .orderedAscending })
    }

    func testLegacyFixtureOnlyWhenAsked() {
        XCTAssertFalse(LaunchOptions(["app"]).legacy)
        XCTAssertTrue(LaunchOptions(["app", "-legacy"]).legacy)
        XCTAssertTrue(LaunchOptions(["app", "-open", "notes,tasks"]).legacy)
    }

    func testSearchMatchesTitleOrDescriptionAndCanBeEmpty() {
        XCTAssertEqual(Search.filter(Fixtures.registry, "note").map(\.id), ["notebooks", "notes"])
        XCTAssertEqual(Search.filter(Fixtures.registry, "docker").map(\.id), ["containers"])
        XCTAssertTrue(Search.filter(Fixtures.registry, "xxxyyy").isEmpty)
        XCTAssertEqual(Search.filter(Fixtures.registry, "  ").count, 15)
    }

    func testEnterOpensFirstMatchAndResetsSearch() {
        let d = desktop()
        d.query = "calc"
        XCTAssertEqual(d.openFirstMatch()?.id, "calculator")
        XCTAssertEqual(d.query, "")
        d.query = "xxxyyy"
        XCTAssertNil(d.openFirstMatch())
        XCTAssertEqual(d.query, "xxxyyy", "no match leaves the text for editing")
    }

    func testEmptyRegistryIsDistinctFromZeroResults() async {
        let d = Desktop(); d.store = nil; d.registryDelay = .zero; d.source = []
        await d.loadRegistry()
        XCTAssertEqual(d.catalog, .loaded)
        XCTAssertTrue(d.apps.isEmpty)
        let e = desktop(); e.query = "xxxyyy"
        XCTAssertFalse(e.apps.isEmpty); XCTAssertTrue(e.results.isEmpty)
    }

    func testFailedThenRetryLoadsAndKeepsOpenWindows() async {
        let d = Desktop(); d.store = nil; d.registryDelay = .zero
        d.snapshot = Snapshot(windows: [WindowState(appID: "notes"), WindowState(appID: "gone")], showingHome: false,
                              frames: ["notes": FrameState(draft: "Kept")])
        d.failNextLoad = true
        await d.loadRegistry()
        XCTAssertEqual(d.catalog, .failed)
        XCTAssertEqual(d.snapshot.windows.count, 2, "a failed load keeps restored windows")
        await d.loadRegistry()
        XCTAssertEqual(d.catalog, .loaded)
        XCTAssertEqual(d.snapshot.windows.map(\.appID), ["notes", "gone"], "a refresh never closes a window")
        XCTAssertEqual(d.snapshot.frames["notes"]?.draft, "Kept")
    }

    /// Tasks restored on a relaunch without -legacy stays open with its draft.
    func testRelaunchWithoutLegacyKeepsTasksWork() async {
        let d = Desktop(); d.store = nil; d.registryDelay = .zero
        d.snapshot = Snapshot(windows: [WindowState(appID: "tasks")], showingHome: true,
                              frames: ["tasks": FrameState(draft: "Buy pears")])
        await d.loadRegistry()
        XCTAssertFalse(d.apps.contains { $0.id == "tasks" })
        XCTAssertEqual(d.snapshot.frames["tasks"]?.draft, "Buy pears")
        XCTAssertEqual(d.app("tasks")?.frame, .legacy)
        d.open("tasks")
        XCTAssertEqual(d.front?.appID, "tasks")
    }

    func testReselectingKeepsFrameStateAndLoads() {
        let d = desktop()
        d.open("notes")
        d.frame("notes").wrappedValue.draft = "Draft"
        d.open("calculator"); d.goHome(); d.open("notes")
        XCTAssertEqual(d.front?.appID, "notes")
        XCTAssertEqual(d.front?.loads, 1)
        XCTAssertEqual(d.snapshot.frames["notes"]?.draft, "Draft")
        XCTAssertTrue(d.hasUnsavedWork("notes"))
        XCTAssertFalse(d.hasUnsavedWork("calculator"))
    }

    func testReloadResetsOnlyThatFrame() {
        let d = desktop()
        d.open("notes"); d.frame("notes").wrappedValue.draft = "A"
        d.open("tasks"); d.frame("tasks").wrappedValue.draft = "B"
        d.reload("notes")
        XCTAssertEqual(d.snapshot.frames["notes"]?.draft, "")
        XCTAssertEqual(d.snapshot.frames["tasks"]?.draft, "B")
        XCTAssertEqual(d.snapshot.windows.first { $0.appID == "notes" }?.loads, 2)
    }

    func testStaleActionsAndBindingsDoNothing() {
        let d = desktop()
        d.open("notes"); d.open("tasks")
        let staleBinding = d.frame("notes")
        d.close("notes")
        staleBinding.wrappedValue.draft = "late write"
        XCTAssertNil(d.snapshot.frames["notes"], "a closed frame is not resurrected")
        d.close("notes"); d.reload("notes"); d.setLayout("notes", .left)
        XCTAssertEqual(d.snapshot.windows.map(\.appID), ["tasks"])
        d.close("tasks")
        XCTAssertTrue(d.snapshot.showingHome)
    }

    func testSnapLeavesAGap() {
        let s = CGRect(x: 0, y: 0, width: 1000, height: 700)
        XCTAssertEqual(Geometry.snap(for: CGPoint(x: 5, y: 300), in: s), .left)
        XCTAssertEqual(Geometry.snap(for: CGPoint(x: 500, y: 5), in: s), .full)
        XCTAssertEqual(Geometry.snap(for: CGPoint(x: 5, y: 695), in: s), .bottomLeft)
        XCTAssertNil(Geometry.snap(for: CGPoint(x: 500, y: 350), in: s))
        let l = Geometry.rect(for: WindowState(appID: "a", layout: .left), in: s)
        let r = Geometry.rect(for: WindowState(appID: "b", layout: .right), in: s)
        XCTAssertEqual(r.minX - l.maxX, Geometry.gap)
    }

    func testFloatingWindowFitsAfterRotation() {
        let wide = CGRect(x: 0, y: 0, width: 1180, height: 800), tall = CGRect(x: 0, y: 0, width: 800, height: 1180)
        var w = WindowState(appID: "a")
        w.unit = Geometry.normal(CGRect(x: 700, y: 100, width: 470, height: 600), wide)
        XCTAssertTrue(tall.contains(Geometry.rect(for: w, in: tall)))
    }

    func testCalculatorNeverTraps() {
        XCTAssertEqual(Calc.evaluate("7×6"), "42")
        XCTAssertEqual(Calc.evaluate("99999999999999999999"), "Error")
        XCTAssertEqual(Calc.evaluate("9223372036854775807+1"), "Error")
        var d = "0"
        for _ in 0..<40 { d = Calc.press("9", on: d) }
        XCTAssertEqual(d.count, Calc.maxDigits)
        XCTAssertEqual(Calc.press("+", on: "7×"), "7+")
        XCTAssertEqual(Calc.press("4", on: "Error"), "4")
    }

    /// A negative result can be calculated on, in either minus sign, and stays overflow-safe.
    func testCalculatorNegatives() {
        XCTAssertEqual(Calc.evaluate("3−5"), "−2")
        XCTAssertEqual(Calc.evaluate("−2+1"), "−1")
        XCTAssertEqual(Calc.evaluate(String(-2) + "+1"), "−1")
        XCTAssertEqual(Calc.evaluate("−9223372036854775807−1"), "−9223372036854775808")
        XCTAssertEqual(Calc.evaluate("−9223372036854775807−2"), "Error")
        XCTAssertEqual(Calc.evaluate("−9223372036854775808"), "Error")   // magnitude does not fit while parsing
        var d = "0"
        for k in ["3", "−", "5", "=", "+", "1", "="] { d = Calc.press(k, on: d) }
        XCTAssertEqual(d, "−1")
    }

    /// = straight after an operator keeps the entry instead of applying it to 0.
    func testEqualsAfterOperatorKeepsEntry() {
        XCTAssertEqual(Calc.press("=", on: "7×"), "7")
        XCTAssertEqual(Calc.press("=", on: "12+"), "12")
        XCTAssertEqual(Calc.press("=", on: "0"), "0")
    }

    func testSubmitAndOpenFirstMatchShareOneRule() {
        let d = desktop()
        d.query = "calc"
        XCTAssertEqual(d.firstMatch?.id, "calculator")
        d.query = "xxxyyy"
        XCTAssertNil(d.firstMatch)
    }

    func testReduceMotionGuards() {
        XCTAssertNil(DotsTiming.fade(reduceMotion: true))
        XCTAssertNil(DotsTiming.shell(reduceMotion: true))
        XCTAssertNotNil(DotsTiming.fade(reduceMotion: false))
        XCTAssertGreaterThan(DotsTiming.hold(reduceMotion: true), DotsTiming.hold(reduceMotion: false))
    }

    func testTabletWithKeyboardStaysTablet() {
        // The shell measures the window without the keyboard: an iPad mini landscape is 1133 × 744.
        XCTAssertFalse(Metrics(size: CGSize(width: 1133, height: 744)).isPhone)
        XCTAssertTrue(Metrics(size: CGSize(width: 932, height: 430)).isPhone)   // phone on its side
        XCTAssertTrue(Metrics(size: CGSize(width: 360, height: 780)).isPhone)
        XCTAssertEqual(Metrics(size: CGSize(width: 1366, height: 1024)).groupWidth, 720)
    }

    func testSnapshotRoundTrips() throws {
        let d = desktop()
        d.open("notes"); d.open("tasks")
        d.setLayout("notes", .left); d.setLayout("tasks", .right)
        d.frame("notes").wrappedValue.draft = "Keep me"
        d.goHome()
        let back = try JSONDecoder().decode(Snapshot.self, from: JSONEncoder().encode(d.snapshot))
        XCTAssertEqual(back, d.snapshot)
    }

    func testLaunchOptionsParse() {
        let o = LaunchOptions(["app", "-reset", "-state", "empty", "-open", "notes", "-layout", "notes:left",
                               "-query", "zz", "-wallpaper", "light", "-search", "opaque"])
        XCTAssertTrue(o.reset); XCTAssertEqual(o.state, .empty); XCTAssertEqual(o.open, ["notes"])
        XCTAssertEqual(LaunchOptions(["app"]).state, .loaded)
        XCTAssertEqual(o.layouts["notes"], .left); XCTAssertEqual(o.query, "zz")
        XCTAssertEqual(o.wallpaper, .light); XCTAssertTrue(o.opaqueSearch)
    }
}
