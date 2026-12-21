// The prototype's UI as data. A UI test that opens each screen a manifest names (launch arguments, then taps and
// swipes), and writes what the screen holds: every accessibility element's type, label, value, state and frame in
// points, with a screenshot. extract.mjs runs it and turns the result into the spec the web app is checked against.
//
// Shared by every prototype: each project.yml adds a UI-testing target with this file as its source. The runner reads
// SPEC_SCREENS (the manifest) and SPEC_OUT (where to write), passed by xcodebuild as TEST_RUNNER_SPEC_SCREENS and
// TEST_RUNNER_SPEC_OUT.
import XCTest

final class PrototypeSpecCapture: XCTestCase {
    override func setUp() { continueAfterFailure = true }

    func testCaptureScreens() throws {
        let env = ProcessInfo.processInfo.environment
        guard let manifestPath = env["SPEC_SCREENS"], let out = env["SPEC_OUT"] else {
            throw XCTSkip("Run through extract.mjs: SPEC_SCREENS and SPEC_OUT are not set.")
        }
        let manifest = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: manifestPath))) as! [String: Any]
        let bundle = manifest["bundle"] as! String
        let settle = manifest["settle"] as? Double ?? 1.5
        let only = env["SPEC_ONLY"].map { Set($0.split(separator: ",").map(String.init)) }
        try FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)

        for screen in manifest["screens"] as! [[String: Any]] {
            let id = screen["id"] as! String
            if let only, !only.contains(id) { continue }
            let app = XCUIApplication(bundleIdentifier: bundle)
            app.terminate()
            app.launchArguments = screen["launch"] as? [String] ?? []
            app.launch()
            // When the prototype started: its sample times count back from here, so the web's are given the same clock.
            let launchedAt = Date().timeIntervalSince1970
            // Launch arguments apply 0.4 s after the window is up; animations then settle.
            Thread.sleep(forTimeInterval: settle)
            var problems: [String] = []
            for step in screen["steps"] as? [[String: Any]] ?? [] {
                if let problem = Self.perform(step, in: app) { problems.append(problem) }
                Thread.sleep(forTimeInterval: step["wait"] as? Double ?? 0.8)
            }
            let snapshot = try app.snapshot()
            let window = app.windows.firstMatch.frame
            let shot = XCUIScreen.main.screenshot()
            try shot.pngRepresentation.write(to: URL(fileURLWithPath: "\(out)/\(id).png"))
            let record: [String: Any] = [
                "id": id,
                "window": ["width": window.width, "height": window.height],
                "launchedAt": (launchedAt * 1000).rounded(),
                "scale": window.width > 0 ? (shot.image.size.width * shot.image.scale / window.width).rounded() : 0,
                "problems": problems,
                "tree": node(snapshot),
            ]
            let data = try JSONSerialization.data(withJSONObject: record, options: [.prettyPrinted, .sortedKeys])
            try data.write(to: URL(fileURLWithPath: "\(out)/\(id).json"))
            XCTAssertTrue(problems.isEmpty, "\(id): \(problems.joined(separator: "; "))")
        }
    }

    /// One step: { tap | longPress | swipeLeft | swipeRight: label, type?, index? }, { swipe: up|down|left|right },
    /// A tap may name alternatives, [label, …]: it taps the first that's there (iPhone's back button, iPad's sidebar).
    /// { typeText: text, into?: label }, { wait: seconds } alone. Returns a problem, or nil. The feature runner
    /// (prototype-features/FeatureRunner.swift) opens its screens with these steps too.
    static func perform(_ step: [String: Any], in app: XCUIApplication) -> String? {
        func find(_ label: String) -> XCUIElement? {
            let name = step["type"] as? String
            let type = Self.types.first(where: { $0.value == name })?.key ?? .any
            let query = app.descendants(matching: type).matching(NSPredicate(format: "label == %@ OR identifier == %@", label, label))
            let element = query.element(boundBy: step["index"] as? Int ?? 0)
            if element.waitForExistence(timeout: 5) { return element }
            // A text field with no label is known by its placeholder, which a query predicate doesn't always reach.
            for kind in [XCUIElement.ElementType.textField, .textView, .searchField] {
                let fields = app.descendants(matching: kind)
                for index in 0..<fields.count where fields.element(boundBy: index).placeholderValue == label {
                    return fields.element(boundBy: index)
                }
            }
            return nil
        }
        if let labels = (step["tap"] as? [String]) ?? (step["tap"] as? String).map({ [$0] }) {
            guard let element = labels.lazy.compactMap(find).first else { return "no \"\(labels.joined(separator: "\" or \""))\" to tap" }
            element.tap()
        } else if let label = step["longPress"] as? String {
            guard let element = find(label) else { return "no \"\(label)\" to press" }
            element.press(forDuration: 1.0)
        } else if let label = step["swipeLeft"] as? String {
            guard let element = find(label) else { return "no \"\(label)\" to swipe" }
            element.swipeLeft()
        } else if let label = step["swipeRight"] as? String {
            guard let element = find(label) else { return "no \"\(label)\" to swipe" }
            element.swipeRight()
        } else if let direction = step["swipe"] as? String {
            let target = app.windows.firstMatch
            switch direction {
            case "up": target.swipeUp()
            case "down": target.swipeDown()
            case "left": target.swipeLeft()
            default: target.swipeRight()
            }
        } else if let text = step["typeText"] as? String {
            if let label = step["into"] as? String {
                guard let element = find(label) else { return "no \"\(label)\" to type into" }
                element.tap()
                element.typeText(text)
            } else {
                app.typeText(text)
            }
        }
        return nil
    }

    /// An element and its descendants, as plain data.
    private func node(_ element: XCUIElementSnapshot) -> [String: Any] {
        var out: [String: Any] = [
            "type": Self.types[element.elementType] ?? "type\(element.elementType.rawValue)",
            "frame": [element.frame.minX, element.frame.minY, element.frame.width, element.frame.height].map { ($0 * 100).rounded() / 100 },
            "enabled": element.isEnabled,
            "selected": element.isSelected,
        ]
        if !element.label.isEmpty { out["label"] = element.label }
        if !element.identifier.isEmpty { out["identifier"] = element.identifier }
        if let value = element.value.map({ "\($0)" }), !value.isEmpty { out["value"] = value }
        if let placeholder = element.placeholderValue, !placeholder.isEmpty { out["placeholder"] = placeholder }
        if element.hasFocus { out["focused"] = true }
        let children = element.children.map(node)
        if !children.isEmpty { out["children"] = children }
        return out
    }

    static let types: [XCUIElement.ElementType: String] = [
        .application: "application", .window: "window", .other: "other", .group: "group", .button: "button",
        .staticText: "staticText", .textField: "textField", .secureTextField: "secureTextField", .searchField: "searchField",
        .textView: "textView", .image: "image", .icon: "icon", .cell: "cell", .table: "table", .collectionView: "collectionView",
        .scrollView: "scrollView", .navigationBar: "navigationBar", .toolbar: "toolbar", .tabBar: "tabBar", .switch: "switch",
        .toggle: "toggle", .slider: "slider", .picker: "picker", .pickerWheel: "pickerWheel", .menu: "menu",
        .menuItem: "menuItem", .menuButton: "menuButton", .popUpButton: "popUpButton", .link: "link", .alert: "alert",
        .sheet: "sheet", .segmentedControl: "segmentedControl", .activityIndicator: "activityIndicator",
        .progressIndicator: "progressIndicator", .keyboard: "keyboard", .key: "key", .statusBar: "statusBar",
        .scrollBar: "scrollBar", .outline: "outline", .outlineRow: "outlineRow", .webView: "webView", .map: "map",
    ]
}
