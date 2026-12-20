import XCTest

/// Issue #4: similar names by tag, switch file, compare modes, copy, edit a long line,
/// refused save keeps draft, exact save, cancel file delete and cancel skill delete.
final class ScenarioUITests: XCTestCase {
    var app: XCUIApplication!
    override func setUp() { continueAfterFailure = false; app = XCUIApplication() }

    func launch(_ args: [String] = []) { app.launchArguments = args; app.launch() }
    func el(_ id: String) -> XCUIElement { app.descendants(matching: .any)[id].firstMatch }
    func tap(_ id: String) { XCTAssertTrue(el(id).waitForExistence(timeout: 5), id); el(id).tap() }
    func capture(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = (UIDevice.current.userInterfaceIdiom == .phone ? "phone-" : "tablet-") + name
        a.lifetime = .keepAlways
        add(a)
    }

    var editor: XCUIElement { app.textViews["editorText"] }
    var draftText: String { editor.value as? String ?? "" }

    /// Works for stack (phone), two panes with Library sheet (mini portrait) and three panes.
    func chooseTag(_ t: String) {
        if !el("library.\(t)").waitForExistence(timeout: 2), el("libraryButton").exists { tap("libraryButton") }
        tap("library.\(t)")
    }
    func openReader(refusal: Bool = true, inspectSends: Bool = false) {
        launch(["-reader"] + (refusal ? [] : ["-no-refusal"]) + (inspectSends ? ["-inspect-sends"] : []))
        XCTAssertTrue(el("reader.name").waitForExistence(timeout: 5))
    }
    func showMore() { tap("more") }

    func testCompleteScenario() {
        launch()
        chooseTag("release")
        let search = app.textFields["query"]
        search.tap(); search.typeText("evidence\n")
        XCTAssertTrue(el("skill.release-check").waitForExistence(timeout: 3))
        XCTAssertTrue(el("skill.release-notes").exists)
        tap("skill.release-check")
        XCTAssertEqual(el("reader.name").label, "release-check")

        tap("file.checks.md")
        XCTAssertEqual(el("reader.path").label, "checks.md")
        app.segmentedControls["readMode"].buttons["Source"].tap()
        XCTAssertTrue(el("source").exists)
        capture("source")
        if el("copy").exists { tap("copy") } else { showMore(); tap("copyItem") }
        XCTAssertTrue(el("toast").waitForExistence(timeout: 3))

        tap("edit")
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        editor.tap()
        let added = " EDITED-" + String(repeating: "long", count: 40)
        editor.typeText(added)
        let beforeSave = draftText
        XCTAssertTrue(beforeSave.contains(added))
        tap("save")
        XCTAssertTrue(el("saveBanner").waitForExistence(timeout: 3))
        XCTAssertEqual(draftText, beforeSave, "draft kept after refusal")
        XCTAssertLessThanOrEqual(editor.frame.width, app.windows.firstMatch.frame.width)
        tap("save")
        XCTAssertTrue(el("reader.name").waitForExistence(timeout: 5))
        XCTAssertEqual(el("reader.path").label, "checks.md")
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", "EDITED-long")).firstMatch.exists)
        XCTAssertEqual(app.segmentedControls["readMode"].buttons["Source"].isSelected, true, "mode kept per file")

        showMore(); tap("deleteFile")
        XCTAssertTrue(app.alerts["Delete file \u{201C}checks.md\u{201D}?"].waitForExistence(timeout: 3))
        capture("file")
        app.alerts.buttons["Keep File"].tap()
        XCTAssertTrue(el("file.checks.md").exists)

        showMore(); tap("deleteSkill")
        XCTAssertTrue(app.alerts["Delete skill \u{201C}release-check\u{201D}?"].waitForExistence(timeout: 3))
        capture("skill")
        app.alerts.buttons["Keep Skill"].tap()
        XCTAssertEqual(el("reader.name").label, "release-check")
    }

    func testRapidSaveTapsSaveOnce() {
        openReader(refusal: false, inspectSends: true)
        XCTAssertEqual(el("reader.path").value as? String, "sends=0")
        tap("edit")
        editor.tap(); editor.typeText("!")
        app.buttons["save"].doubleTap()
        XCTAssertTrue(editor.waitForNonExistence(timeout: 4))
        XCTAssertTrue(el("reader.name").waitForExistence(timeout: 5))
        XCTAssertEqual(el("reader.path").value as? String, "sends=1")
    }

    func testRefusalAndDraftSurviveRotationAndPreview() {
        openReader(); tap("edit"); editor.tap(); editor.typeText("ROTATE-ME")
        tap("save")
        XCTAssertTrue(el("saveBanner").waitForExistence(timeout: 3))
        XCUIDevice.shared.orientation = .landscapeLeft
        if app.buttons["hideKeyboard"].waitForExistence(timeout: 2) { tap("hideKeyboard") }
        app.segmentedControls["editorMode"].buttons["Preview"].tap()
        XCUIDevice.shared.orientation = .portrait
        app.segmentedControls["editorMode"].buttons["Write"].tap()
        XCTAssertTrue(el("saveBanner").exists)
        XCTAssertTrue(draftText.contains("ROTATE-ME"))
        tap("cancel")
        XCTAssertTrue(app.buttons["Keep Editing"].waitForExistence(timeout: 3))
        app.buttons["Keep Editing"].tap()
        XCTAssertTrue(draftText.contains("ROTATE-ME"))
    }

    func testKeyboardSaveAndCancel() {
        openReader(refusal: false); tap("edit")
        editor.tap(); editor.typeText("k")
        app.typeKey("s", modifierFlags: .command)
        XCTAssertTrue(editor.waitForNonExistence(timeout: 4))
        XCTAssertTrue(el("reader.name").waitForExistence(timeout: 5))
        tap("edit")
        XCTAssertTrue(editor.waitForExistence(timeout: 3))
        editor.tap()
        app.typeKey(".", modifierFlags: .command)
        XCTAssertTrue(editor.waitForNonExistence(timeout: 3))
        XCTAssertTrue(el("reader.name").waitForExistence(timeout: 3))
    }

    func testInstalledMenu() {
        launch(["-installed", "-reader"])
        tap("windowMenu")
        capture("window")
        app.buttons["About This Study"].tap()
        app.alerts.buttons["OK"].tap()
        XCTAssertTrue(app.buttons["edit"].isHittable)
        XCTAssertTrue(app.buttons["more"].isHittable)
    }

    func testFailedRecoveryAndTargets() {
        launch(["-failed"]); tap("tryAgain")
        XCTAssertTrue(el("library.All Skills").waitForExistence(timeout: 5) || el("libraryButton").exists)
        app.terminate(); openReader()
        for id in ["edit", "more"] {
            let target = app.buttons[id]
            print("Toolbar", id, target.frame)
            // Native bars report a 36 pt inner height. testToolbarEdges checks the actual vertical hit area.
            XCTAssertGreaterThanOrEqual(target.frame.width, 44, id)
        }
        for b in app.segmentedControls["readMode"].buttons.allElementsBoundByIndex {
            XCTAssertGreaterThanOrEqual(b.frame.height, 44)
        }
    }

    func testToolbarEdges() {
        openReader()
        tap("file.checks.md")
        app.segmentedControls["readMode"].buttons["Source"].tap()
        app.swipeUp()
        capture("after-swipe")
        for dy in [-21.0, 21.0] {
            for id in ["edit", "more"] {
                let target = app.buttons[id]
                print("Toolbar", id, target.frame, dy)
                target.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
                    .withOffset(CGVector(dx: 0, dy: dy)).tap()
                if id == "edit" {
                    XCTAssertTrue(editor.waitForExistence(timeout: 3))
                    tap("cancel")
                } else {
                    XCTAssertTrue(el("deleteFile").waitForExistence(timeout: 3))
                    el("deleteFile").tap()
                    app.alerts.buttons["Keep File"].tap()
                    XCTAssertTrue(el("deleteFile").waitForNonExistence(timeout: 3))
                }
            }
        }
    }
}
