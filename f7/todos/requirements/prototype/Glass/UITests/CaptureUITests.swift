import XCTest

/// State captures. Appearance comes from the simulator (`xcrun simctl ui <id> appearance dark`).
/// Each method launches its own fixture; run any one with -only-testing.
final class CaptureUITests: TodosUITestCase {

    func testCaptureRoot() {
        launch(["open": isPhone ? "lists" : "today"])
        // 700–899pt iPads have no sidebar. The Lists button opens it.
        if !app.buttons["smart-today"].waitForExistence(timeout: 3), app.buttons["listsButton"].exists {
            app.buttons["listsButton"].tap()
        }
        XCTAssertTrue(app.buttons["smart-today"].waitForExistence(timeout: 5))
        capture("root")
    }

    func testCaptureToday() {
        launch(["open": "today"])
        XCTAssertTrue(row("Send the venue deposit").waitForExistence(timeout: 5))
        capture("today")
        type("Water the plants")
        capture("today-typing")
    }

    func testCaptureSelectedDetail() {
        launch(["open": "today", "detail": "Review the rollout checklist"])
        XCTAssertTrue(app.buttons["detailDelete"].waitForExistence(timeout: 5))
        capture("selected-detail")
    }

    func testCaptureRotated() {
        let title = "Review the rollout checklist"
        launch(["open": "today", "detail": title])
        let field = app.descendants(matching: .any)["detailTitle"]
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        XCTAssertEqual(field.value as? String, title)
        XCUIDevice.shared.orientation = .landscapeLeft
        settle()
        capture("rotated-detail")
        let window = app.windows.firstMatch.frame
        XCTAssertGreaterThan(window.width, window.height, "landscape")
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        XCTAssertEqual(field.value as? String, title)
    }

    func testCaptureInlineComparison() {
        launch(["open": "today", "entry": "inline"])
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        capture("inline-entry")
        type("Water the plants")
        capture("inline-entry-typing")
    }

    func testCaptureScrolledUnderGlass() {
        // Swipe the todos collection, not the iPad sidebar.
        func todos() -> XCUIElement {
            app.collectionViews.containing(.button, identifier: "row-Send the venue deposit").firstMatch
        }
        launch(["open": "all", "board": "long"])
        XCTAssertTrue(todos().waitForExistence(timeout: 5))
        todos().swipeUp(velocity: .slow)
        capture("floating-over-rows")
        launch(["open": "all", "board": "long", "entry": "inline"])
        XCTAssertTrue(todos().waitForExistence(timeout: 5))
        todos().swipeUp(velocity: .slow)
        capture("inline-over-rows")
    }

    func testCaptureLoading() {
        launch(["state": "loading"])
        XCTAssertTrue(app.activityIndicators.firstMatch.waitForExistence(timeout: 5))
        capture("loading")
    }

    func testCaptureEmpty() {
        launch(["state": "empty", "open": "today"])
        XCTAssertTrue(app.staticTexts["No Todos"].waitForExistence(timeout: 5))
        capture("empty")
        open("smart-completed")
        capture("empty-completed")
    }

    func testCaptureNoLists() {
        launch(["state": "noLists", "open": "today"])
        XCTAssertTrue(app.staticTexts["No Lists"].waitForExistence(timeout: 5))
        XCTAssertFalse(field.exists, "no composer without a list")
        capture("no-lists")
    }

    func testCaptureLoadFailureAndRecovery() {
        launch(["state": "failed", "open": "today"])
        let tryAgain = app.buttons["tryAgain"]
        XCTAssertTrue(tryAgain.waitForExistence(timeout: 5))
        capture("load-failed")
        assertTarget(tryAgain)
        tryAgain.tap()
        XCTAssertTrue(row("Send the venue deposit").waitForExistence(timeout: 5))
        capture("load-recovered")
    }

    func testCaptureMinimumFrame() {
        launch(["frame": "360x420", "open": "today"])
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        capture("frame-360x420")
        type("Fits")
        capture("frame-360x420-keyboard")
        XCTAssertTrue(addButton.isHittable, "Add stays reachable above the keyboard")
    }

    func testCaptureMaximumType() {
        launch(["open": "today"], extra: ["-UIPreferredContentSizeCategoryName",
                                          "UICTContentSizeCategoryAccessibilityXXXL"])
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        capture("max-type")
        type("Water the plants")
        capture("max-type-typing")
    }
}
