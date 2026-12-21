// An app's features run on its prototype: a UI test that plays each scenario run.mjs hands it (FEATURES_PLAN), as a
// person would, and writes whether each passed (FEATURES_OUT). The steps are those of features.js, done here with
// XCUITest; each scenario opens its screen as the UI spec does (SpecCapture.swift's steps).
//
// Shared by every prototype: each project.yml adds this file to its UI-testing target, beside SpecCapture.swift.
import XCTest

final class PrototypeFeatureRunner: XCTestCase {
    override func setUp() { continueAfterFailure = true }

    func testRunScenarios() throws {
        let env = ProcessInfo.processInfo.environment
        guard let planPath = env["FEATURES_PLAN"], let out = env["FEATURES_OUT"] else {
            throw XCTSkip("Run through run.mjs: FEATURES_PLAN and FEATURES_OUT are not set.")
        }
        let plan = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: planPath))) as! [String: Any]
        let bundle = plan["bundle"] as! String
        let settle = plan["settle"] as? Double ?? 1.5
        var results: [String: Any] = [:]

        for scenario in plan["scenarios"] as! [[String: Any]] {
            let key = scenario["key"] as! String, name = scenario["name"] as! String
            let app = XCUIApplication(bundleIdentifier: bundle)
            app.terminate()
            app.launchArguments = scenario["launch"] as? [String] ?? []
            app.launch()
            Thread.sleep(forTimeInterval: settle)
            var failure: String?
            for step in scenario["open"] as? [[String: Any]] ?? [] {
                if let problem = PrototypeSpecCapture.perform(step, in: app) { failure = "opening the screen: \(problem)"; break }
                Thread.sleep(forTimeInterval: step["wait"] as? Double ?? 0.8)
            }
            if failure == nil {
                for step in scenario["steps"] as! [[String: Any]] {
                    let text = step["text"] as! String
                    if let problem = perform(step["action"] as! [String: String], in: app) { failure = "\(text): \(problem)"; break }
                    Thread.sleep(forTimeInterval: 0.6)
                }
            }
            print("\(failure == nil ? "PASS" : "FAIL") \(name)\(failure.map { " — " + $0 } ?? "")")
            results[key] = failure.map { ["passed": false, "failure": $0] } ?? ["passed": true]
            XCTAssertNil(failure, name)
        }
        let data = try JSONSerialization.data(withJSONObject: results, options: [.prettyPrinted, .sortedKeys])
        try data.write(to: URL(fileURLWithPath: out))
    }

    /// One step of features.js. Returns what went wrong, or nil.
    private func perform(_ step: [String: String], in app: XCUIApplication) -> String? {
        if let name = step["tap"] {
            guard let element = shown(name, in: app) else { return "nothing named \"\(name)\" on screen" }
            element.tap()
        } else if let name = step["hold"] {
            guard let element = shown(name, in: app) else { return "nothing named \"\(name)\" on screen" }
            element.press(forDuration: 1.0)
        } else if let name = step["swipeLeft"] {
            guard let element = shown(name, in: app) else { return "nothing named \"\(name)\" on screen" }
            element.swipeLeft()
        } else if let text = step["type"] {
            app.typeText(text)
        } else if let name = step["see"] {
            if shown(name, in: app) == nil { return "\"\(name)\" is not on screen" }
        } else if let name = step["notSee"] {
            if !until({ self.shown(name, in: app, wait: 0) == nil }) { return "\"\(name)\" is still on screen" }
        } else if let name = step["shows"], let text = step["text"] {
            if !until({ self.value(of: name, in: app)?.localizedCaseInsensitiveContains(text) == true }) {
                guard let held = value(of: name, in: app) else { return "nothing named \"\(name)\" on screen" }
                return "\"\(name)\" holds \"\(held)\""
            }
        } else if let name = step["notShows"], let text = step["text"] {
            Thread.sleep(forTimeInterval: 1)
            // Only something on screen can be said not to show the text.
            guard let held = value(of: name, in: app) else { return "nothing named \"\(name)\" on screen" }
            if held.localizedCaseInsensitiveContains(text) { return "\"\(name)\" shows \"\(text)\"" }
        } else {
            return "no such step"
        }
        return nil
    }

    /// The front-most element with that label (or identifier) that is on screen, waiting up to `wait` seconds for it.
    private func shown(_ name: String, in app: XCUIApplication, wait: TimeInterval = 5) -> XCUIElement? {
        let named = NSPredicate(format: "label == %@ OR identifier == %@", name, name)
        let window = app.windows.firstMatch.frame
        let onScreen = { (query: XCUIElementQuery) in
            query.matching(named).allElementsBoundByIndex.filter { element in
                element.exists && !element.frame.isEmpty && element.frame.intersects(window)
            }
        }
        var found: XCUIElement?
        _ = until(timeout: wait) {
            // An alert or an action sheet is in front of the screen it asks about, and its buttons can share a name with
            // the screen's (a page's Remove Volume and the question's), so it is looked in first. Otherwise the last is
            // the front-most: a menu comes after the screen it covers.
            let asking = onScreen(app.alerts.descendants(matching: .any)) + onScreen(app.sheets.descendants(matching: .any))
            found = asking.last ?? onScreen(app.descendants(matching: .any)).last
            return found != nil
        }
        return found
    }

    /// What the element with that name holds, or nil when nothing with that name is on screen.
    private func value(of name: String, in app: XCUIApplication) -> String? {
        guard let element = shown(name, in: app, wait: 0) else { return nil }
        return (element.value as? String) ?? element.label
    }

    /// Whether the check holds within the time, trying every 0.2 s.
    private func until(timeout: TimeInterval = 5, _ check: () -> Bool) -> Bool {
        let end = Date().addingTimeInterval(timeout)
        repeat {
            if check() { return true }
            Thread.sleep(forTimeInterval: 0.2)
        } while Date() < end
        return check()
    }
}
