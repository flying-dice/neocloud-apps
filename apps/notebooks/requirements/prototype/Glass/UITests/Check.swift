import XCTest

@MainActor final class Check: XCTestCase {
    let app = XCUIApplication()
    var phone: Bool { min(app.frame.width, app.frame.height) < 500 }

    func launch(_ args: String...) {
        continueAfterFailure = false
        if XCUIDevice.shared.orientation != .portrait { XCUIDevice.shared.orientation = .portrait }
        app.launchArguments = args
        app.launch()
        usleep(550000)
    }

    func shot(_ name: String) {
        usleep(300000)
        let raw = XCUIScreen.main.screenshot().image
        var image = raw
        // XCUIScreen on 27.2 may report portrait sensor order in landscape.
        if app.frame.width > app.frame.height, let cg = raw.cgImage, cg.height > cg.width {
            let oriented = UIImage(cgImage: cg, scale: 1, orientation: .left)
            let format = UIGraphicsImageRendererFormat()
            format.scale = 1
            image = UIGraphicsImageRenderer(size: oriented.size, format: format).image { _ in
                oriented.draw(at: .zero)
            }
        }
        let a = XCTAttachment(data: image.pngData()!, uniformTypeIdentifier: "public.png")
        a.name = (phone ? "phone-" : "mini-") + name
        a.lifetime = .keepAlways
        add(a)
    }

    func probe(_ name: String) {
        print(name, app.debugDescription)
        shot(name)
    }

    func target(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }

    @discardableResult func wait(_ id: String) -> XCUIElement {
        let e = target(id)
        XCTAssertTrue(e.exists || e.waitForExistence(timeout: 6), id)
        return e
    }

    func hit(_ id: String, dx: CGFloat = 0, dy: CGFloat = 0) {
        let e = wait(id)
        if !e.isHittable { usleep(600000) }
        XCTAssertTrue(e.isHittable, id)
        print("EDGE", id, e.frame, dx, dy)
        if dx == 0 && dy == 0 {
            e.tap()
        } else {
            let m = e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
            m.withOffset(CGVector(dx: dx, dy: dy)).tap()
        }
    }

    var editor: XCUIElement { app.textViews["note.editor"] }
    var draft: String { editor.value as? String ?? "" }
    var device: XCUIDevice { .shared }
    func key(_ letter: String) { app.typeKey(letter, modifierFlags: .command) }
    func menu(_ name: String) {
        hit("note.more", dx: 21)
        let b = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch
        if !b.waitForExistence(timeout: 2) { probe("menu") }
        b.tap()
        usleep(600000)
    }
    func home() {
        device.press(.home)
        sleep(1)
        app.activate()
        usleep(400000)
    }

    // Line index in Fixtures.launch.
    let copyReviewTask = "task.5"

    func testSearchShortcut() {
        launch("-note")
        app.typeKey("f", modifierFlags: [.command, .shift])
        probe("afterF")
        wait("list.search")
        app.typeText("interview")
        XCTAssertTrue(wait("row.Interview notes").isHittable)
        shot("shortcut")
        if phone {
            hit("list.back")
            app.typeKey("f", modifierFlags: [.command, .shift])
            wait("list.search")
            app.typeText("s")
            XCTAssertTrue(wait("list.search").value as? String == "interviews")
        }
    }

    func testToastReplacement() {
        launch("-note")
        key("d")
        XCTAssertEqual(wait("toast").label, "Removed bookmark")
        key("d")
        XCTAssertTrue(wait("toast").label.contains("Bookmarked"))
        shot("toast")
    }

    func testRoute() {
        launch("-note")
        probe("reader")
        hit("related.Navigation map", dy: 21)
        XCTAssertEqual(wait("note.title").label, "Navigation map")
        if !target("backlink.Launch brief").isHittable { app.swipeUp() }
        shot("map")
        hit("backlink.Launch brief")
        XCTAssertEqual(wait("note.title").label, "Launch brief")
        hit("tag.launch", dy: -21)
        XCTAssertEqual(wait("list.title").label, "#launch")
        XCTAssertFalse(target("row.Navigation map").isHittable)
        shot("filter")
        hit("row.Launch brief")
        hit(copyReviewTask, dy: 21)
        usleep(800000)
        XCTAssertEqual(wait(copyReviewTask).value as? String, "Done")
        hit("note.bookmark", dx: -21)
        XCTAssertEqual(wait("note.bookmark").label.lowercased(), "bookmark")
        hit("mode.write", dy: 21)
        XCTAssertTrue(draft.contains("- [x] Review the first-run copy"))
        XCTAssertTrue(draft.contains("[[Navigation map]] #launch"))
        shot("ticked")
    }

    func testRotate() {
        launch("-note")
        hit("mode.write", dy: -21)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 2))
        let text = draft
        editor.typeText("xyz")
        editor.typeKey(.leftArrow, modifierFlags: [])
        let before = draft
        XCTAssertEqual(before, text + "xyz")
        probe("portrait")
        device.orientation = .landscapeLeft
        sleep(1)
        probe("landscape")
        XCTAssertTrue(app.keyboards.firstMatch.exists)
        let mode = wait("mode.read")
        XCTAssertLessThanOrEqual(mode.frame.maxY, app.keyboards.firstMatch.frame.minY)
        print("LANDSCAPE", mode.frame, mode.isHittable, app.keyboards.firstMatch.frame)
        app.typeText("9")
        XCTAssertEqual(draft, text + "xy9z")
        device.orientation = .portrait
        sleep(2)
        XCTAssertEqual(draft, text + "xy9z")
        probe("upright")
        key("e")
        XCTAssertTrue(wait("mode.read").isSelected)
    }

    func testReturnTouch() {
        launch("-note")
        hit("mode.write")
        editor.typeText("xyz")
        device.orientation = .landscapeLeft
        sleep(2)
        let frame = wait("mode.read").frame
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: frame.midX, dy: frame.midY)).tap()
        sleep(1)
        probe("returned")
        XCTAssertTrue(wait("mode.read").isSelected)
        XCTAssertFalse(editor.exists)
        device.orientation = .portrait
    }

    func testConflict() {
        launch("-note")
        hit("mode.write")
        editor.typeText("abc")
        menu("Conflict Demo")
        probe("conflict")
        XCTAssertTrue(draft.contains("abc"))
        let before = draft
        key("n")
        XCTAssertEqual(draft, before)
        hit("conflict.useTheirs", dy: 21)
        probe("confirm")
        home()
        probe("resumed")
        XCTAssertEqual(before, draft)
        XCTAssertTrue(wait("conflict.keepMine").isHittable)
        hit("conflict.keepMine", dy: -21)
        usleep(500000)
        app.alerts.buttons["Keep Mine"].tap()
        sleep(1)
        XCTAssertEqual(before, draft)
        XCTAssertFalse(target("conflict.keepMine").exists)
        shot("kept")
    }

    func testSaveFailure() {
        launch("-note")
        hit("mode.write")
        menu("Fail Next Save")
        if !app.keyboards.firstMatch.exists { editor.tap() }
        editor.typeText("zz")
        sleep(2)
        probe("unsaved")
        XCTAssertTrue(wait("note.message").label.contains("VOS"))
        let original = draft
        if phone { hit("note.back") } else { hit("row.Navigation map") }
        XCTAssertEqual(draft, original)
        editor.typeText("1")
        sleep(2)
        XCTAssertTrue(draft.contains("zz1"))
        XCTAssertFalse(target("note.message").exists)
        shot("restored")
    }

    func testTickFailure() {
        launch("-note")
        menu("Fail Next Tick")
        hit(copyReviewTask)
        sleep(1)
        XCTAssertEqual(wait(copyReviewTask).value as? String, "Not done")
        probe("tickfail")
        XCTAssertTrue(wait("note.message").label.contains("VOS"))
        hit(copyReviewTask)
        sleep(1)
        XCTAssertEqual(wait(copyReviewTask).value as? String, "Done")
        XCTAssertFalse(target("note.message").exists)
    }

    func testRetry() {
        launch("-failed", "-note")
        let old = wait("load.retry").frame
        hit("load.retry", dy: 21)
        key("r")
        wait("load.loading.1"); shot("opening")
        hit("load.cancel", dy: -21)
        sleep(2)
        XCTAssertTrue(wait("load.retry").isHittable)
        key("r")
        wait("load.loading.2"); sleep(3)
        XCTAssertEqual(wait("note.title").label, "Launch brief")
        app.coordinate(withNormalizedOffset:.zero).withOffset(CGVector(dx: old.midX, dy: old.midY)).tap()
        sleep(1)
        probe("repeated")
        XCTAssertEqual(wait("note.title").label, "Launch brief")
        XCTAssertEqual(wait(copyReviewTask).value as? String,"Not done")
    }

    func testLibrary() {
        launch()
        if !phone && app.frame.width < 900 {
            hit("list.more")
            app.buttons["Show Library"].tap()
        }
        probe("library")
        XCTAssertTrue(wait("library.research").label.contains("1 note"))
        XCTAssertFalse(wait("library.research").label.contains("1 notes"))
        hit("library.All Notes")
        hit("list.search", dy: -21)
        app.typeText("interview")
        XCTAssertTrue(wait("row.Interview notes").isHittable)
        shot("search")
        hit("list.compose")
        probe("composer")
        XCTAssertTrue(wait("note.editor").label.contains("Untitled"))
    }

    func testRepeatedTick() {
        launch("-note")
        let btn = wait(copyReviewTask)
        btn.doubleTap()
        sleep(1)
        XCTAssertEqual(btn.value as? String,"Done")
        btn.tap()
        sleep(1)
        XCTAssertEqual(btn.value as? String,"Not done")
    }

    func testInstalled() {
        launch("-installed", "-note")
        hit("launcher")
        probe("window")
        app.buttons["Home Screen"].tap()
        sleep(1)
        XCTAssertEqual(wait("note.title").label, "Launch brief")
    }

    func race(_ after: Bool) throws {
        try XCTSkipIf(UIDevice.current.userInterfaceIdiom != .pad)
        launch("-note", "-slowTick")
        hit(copyReviewTask)
        if after { sleep(3) }
        hit("row.Navigation map")
        if !after { sleep(3) }
        XCTAssertEqual(wait("note.title").label, "Navigation map")
        hit("row.Launch brief")
        XCTAssertEqual(wait(copyReviewTask).value as? String, after ? "Done" : "Not done")
        shot(after ? "tickFirst" : "selectFirst")
    }

    func testSelectFirst() throws { try race(false) }
    func testTickFirst() throws { try race(true) }

    func testReplace() {
        launch("-note")
        menu("Conflict Demo")
        let mine = draft
        XCTAssertTrue(mine.contains("My unsaved"))
        hit("conflict.useTheirs")
        let alert = app.alerts.firstMatch
        XCTAssertTrue(alert.waitForExistence(timeout: 2))
        let cancel = alert.buttons["Cancel"]
        print("CANCEL", cancel.frame)
        cancel.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
            .withOffset(CGVector(dx: -21, dy: 0)).tap()
        XCTAssertEqual(draft, mine)
        hit("conflict.useTheirs")
        alert.buttons["Use Theirs"].tap()
        XCTAssertTrue(draft.contains("Agent update"))
        XCTAssertFalse(draft.contains("My unsaved"))
        shot("theirs")
    }

    func testMinimum() {
        launch("-note", "-width", "360", "-height", "420")
        wait("note.title").swipeUp()
        let row = wait("backlink.Interview notes")
        if !row.isHittable { wait("task.4").swipeUp() }
        probe("minimumEnd")
        hit("backlink.Interview notes")
        XCTAssertEqual(wait("note.title").label, "Interview notes")
    }

    func testRemount() {
        launch("-note")
        hit("mode.write")
        editor.typeText("abc")
        let stored = draft
        hit("mode.read")
        XCTAssertFalse(editor.exists)
        hit("mode.write")
        XCTAssertEqual(draft, stored)
        menu("Conflict Demo")
        let staged = draft
        hit("conflict.useTheirs")
        device.press(.home)
        print("SUSPENDED")
        sleep(7)
        app.activate()
        sleep(1)
        XCTAssertEqual(draft, staged)
        XCTAssertFalse(app.alerts.firstMatch.exists)
        shot("remount")
    }
}
