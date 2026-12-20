import XCTest

/// Shared launch, navigation and capture helpers. Each test launches its own fixture,
/// so any single method can be run alone:
/// xcodebuild test -scheme TodosGlass -destination '…' -only-testing:TodosGlassUITests/ScenarioUITests/testRapidDuplicateSubmissions
@MainActor
class TodosUITestCase: XCTestCase {
    var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        XCUIDevice.shared.orientation = .portrait
    }

    override func tearDownWithError() throws {
        XCUIDevice.shared.orientation = .portrait
    }

    @discardableResult
    func launch(_ args: [String: String] = [:], extra: [String] = []) -> XCUIApplication {
        app = XCUIApplication()
        var list = ["-uitest", "YES"]
        for (k, v) in args.sorted(by: { $0.key < $1.key }) { list += ["-\(k)", v] }
        app.launchArguments = list + extra
        app.launch()
        return app
    }

    var isPhone: Bool { UIDevice.current.userInterfaceIdiom == .phone }
    var windowWidth: CGFloat { app.windows.firstMatch.frame.width }

    func requirePhone() throws {
        try XCTSkipUnless(isPhone, "Phone scenario")
    }

    // MARK: Elements

    var field: XCUIElement { app.textFields["entryField"] }
    var addButton: XCUIElement { app.buttons["entryAdd"] }
    func row(_ title: String) -> XCUIElement { app.buttons["row-\(title)"] }
    func toggle(_ title: String) -> XCUIElement { app.buttons["toggle-\(title)"] }

    var backButton: XCUIElement {
        let bar = app.navigationBars.firstMatch
        let named = bar.buttons["BackButton"]
        return named.exists ? named : bar.buttons.element(boundBy: 0)
    }

    /// The composer's text, or "" while it shows its prompt.
    var fieldText: String {
        let v = field.value as? String ?? ""
        return v == "Type a new todo" ? "" : v
    }

    var diagnostics: String { app.staticTexts["diagnostics"].label }

    func diagnostic(_ key: String) -> Int {
        let pair = diagnostics.split(separator: " ").first { $0.hasPrefix("\(key)=") }
        return pair.flatMap { Int($0.split(separator: "=")[1]) } ?? -1
    }

    func waitFor(_ key: String, atLeast value: Int, timeout: TimeInterval = 15) {
        let deadline = Date().addingTimeInterval(timeout)
        while diagnostic(key) < value && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.2)) }
        XCTAssertGreaterThanOrEqual(diagnostic(key), value, "waiting for \(key)")
    }

    /// Opens a smart list or list from wherever the layout puts the Lists column.
    func open(_ identifier: String) {
        let target = app.buttons[identifier]
        if target.exists && target.isHittable { target.tap(); return }
        if app.buttons["listsButton"].exists {
            app.buttons["listsButton"].tap()
        } else {
            for _ in 0..<3 where !target.exists && backButton.exists { backButton.tap() }
        }
        XCTAssertTrue(target.waitForExistence(timeout: 5), identifier)
        target.tap()
    }

    func type(_ text: String) {
        field.tap()
        field.typeText(text)
    }

    /// Waits up to `timeout` for the frame to stop changing (two equal samples 0.2s apart),
    /// so a navigation animation is not measured, and returns it. It asserts nothing.
    @discardableResult
    func settledFrame(_ e: XCUIElement, timeout: TimeInterval = 2) -> CGRect {
        var last = e.frame
        let deadline = Date().addingTimeInterval(timeout)
        while Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(0.2))
            let now = e.frame
            if now == last { break }
            last = now
        }
        return last
    }

    /// Asserts the settled frame is at least 44 × 44pt.
    func assertTarget(_ e: XCUIElement, file: StaticString = #filePath, line: UInt = #line) {
        let f = settledFrame(e)
        print("target \(e.identifier.isEmpty ? e.label : e.identifier) settled frame \(f)")
        XCTAssertGreaterThanOrEqual(f.width, 44, "\(e) width \(f.width)", file: file, line: line)
        XCTAssertGreaterThanOrEqual(f.height, 44, "\(e) height \(f.height)", file: file, line: line)
    }

    /// Lets a rotation or transition finish before the next tap. Bounded.
    func settle(_ seconds: TimeInterval = 1.5) {
        RunLoop.current.run(until: Date().addingTimeInterval(seconds))
    }

    // MARK: Capture

    /// Unique, exportable names: device-appearance-orientation-name.
    func capture(_ name: String) {
        let env = ProcessInfo.processInfo.environment
        let device = (env["SIMULATOR_DEVICE_NAME"] ?? UIDevice.current.model).replacingOccurrences(of: " ", with: "-")
        let style = UIScreen.main.traitCollection.userInterfaceStyle == .dark ? "dark" : "light"
        let orientation = XCUIDevice.shared.orientation.isLandscape ? "landscape" : "portrait"
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "\(device)-\(style)-\(orientation)-\(name)"
        shot.lifetime = .keepAlways
        add(shot)
    }
}
