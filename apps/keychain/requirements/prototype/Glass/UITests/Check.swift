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
    let first = "row.github.com.octo-studio1"
    let second = "row.github.com.octo-studio7"

    let statusID = "availability.status."
    let reason = "An operator-installed host credential adapter and owner authorization are required."

    func assertUnavailable(_ suffix: String = "") {
        let status = wait(statusID + "unavailable" + suffix)
        XCTAssertTrue(status.label.contains(reason), status.label)
        XCTAssertFalse(target("availability.retry").exists)
        XCTAssertFalse(target("demo.banner").exists)
        XCTAssertFalse(target("list.add").exists)
    }

    func testFailure() {
        launch("-availability", "failed", "-fixtureDelay", "2")
        wait(statusID + "failed")
        let retry = wait("availability.retry")
        XCTAssertGreaterThanOrEqual(retry.frame.height, 44)
        hit("availability.retry", dy: 21)
        wait(statusID + "checking")
        XCTAssertFalse(retry.isEnabled)
        shot("checking")
        assertUnavailable()
        shot("unavailable")
    }

    func testKeyboard() {
        launch("-availability", "timeout", "-fixtureDelay", "1.6", "-probeRetryCount")
        assertUnavailable()
        wait(statusID + "checking")
        wait(statusID + "failed")
        probe("focused")
        app.typeKey("r", modifierFlags: .command)
        wait(statusID + "checking.1")
        app.typeKey("r", modifierFlags: .command)
        assertUnavailable(".1")
    }

    func background() {
        XCUIDevice.shared.press(.home)
        sleep(1)
        app.activate()
        usleep(400000)
    }

    func assertHidden() {
        let field = wait("detail.password")
        XCTAssertEqual(field.value as? String, "Hidden")
        XCTAssertFalse(target("detail.copy").exists)
        XCTAssertFalse(target("detail.toast").exists)
    }

    func testInventory() {
        launch("-demo", "library")
        probe("inventory")
        hit(first)
        probe("detail")
        assertHidden()
        let original = wait("detail.show").frame
        hit("detail.show", dy: 21)
        wait("detail.copy")
        let resulting = wait("detail.show").frame
        XCTAssertEqual(original.midX, resulting.midX, accuracy: 1)
        XCTAssertEqual(original.midY, resulting.midY, accuracy: 1)
        shot("shown")
        hit("detail.copy", dx: -21)
        wait("detail.toast")
        shot("copied")
        hit("detail.show")
        assertHidden()
        hit("detail.delete", dx: 21)
        probe("delete")
        hit("delete.cancel", dy: -21)
        assertHidden()
        hit("detail.show")
        wait("detail.copy")
        background()
        assertHidden()
        shot("resumed")
    }

    func testAdd() {
        launch("-demo", "library")
        hit("list.add", dx: 21)
        probe("add")
        hit("add.shuffle")
        hit("add.cancel", dy: -21)
        probe("discard")
        hit("add.keepEditing", dy: 21)
        usleep(400000)
        background()
        shot("draft")
        XCTAssertTrue(wait("add.preview").label.contains("octo-studio9"))
        hit("add.confirm", dy: 21)
        assertHidden()
        assertIdentity("octo-studio9", service: "gitlab.example")
        probe("added")
    }

    func assertIdentity(_ account: String, service: String = "github.com") {
        let label = wait("detail.identity").label
        print("IDENTITY", label)
        XCTAssertEqual(label, "\(service), account \(account)")
    }

    func testDelete() {
        launch("-demo", "library", "-selected")
        assertIdentity("octo-studio1")
        hit("detail.delete")
        let alert = app.alerts.firstMatch
        XCTAssertTrue(alert.staticTexts.matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", "github.com", "octo-studio1")).firstMatch.exists)
        hit("delete.confirm", dy: 21)
        XCTAssertTrue(target("detail.identity").waitForNonExistence(timeout: 5))
        wait(second)
        XCTAssertFalse(target(first).exists)
        hit(second)
        assertHidden()
        assertIdentity("octo-studio7")
        shot("deleted")
    }

    func testAccount() {
        launch("-demo", "library")
        hit("list.library", dx: -21)
        shot("accounts")
        hit("library.account.octo-studio7")
        wait(second)
        XCTAssertFalse(target(first).exists)
        hit(second)
        assertIdentity("octo-studio7")
        hit("detail.show")
        wait("detail.copy")
        if phone { app.navigationBars.buttons.firstMatch.tap() }
        hit("list.library", dx: -21)
        hit("library.all")
        hit(first)
        assertHidden()
        assertIdentity("octo-studio1")
    }

    func testKeyboardSearch() {
        launch("-demo", "library")
        let field = app.searchFields.firstMatch
        field.tap()
        field.typeText("zz")
        shot("noresults")
        XCTAssertFalse(target(first).exists)
        field.typeText("\u{8}\u{8}git")
        shot("typing")
        wait(first)
        hit(second)
        assertIdentity("octo-studio7")
        shot("filtered")
        assertHidden()
    }

    func testEmpty() {
        launch("-demo", "empty")
        XCTAssertFalse(target(first).exists)
        hit("empty.add", dy: -21)
        hit("add.shuffle")
        hit("add.cancel")
        hit("add.discard")
        wait("empty.add")
        XCTAssertFalse(target("detail.identity").exists)
    }

    func testRapid() {
        launch("-demo", "library", "-fixtureDelay", "2")
        hit(first)
        let show = wait("detail.show")
        show.doubleTap()
        if phone { app.navigationBars.buttons.firstMatch.tap() }
        hit(second)
        sleep(2)
        assertHidden()
        assertIdentity("octo-studio7")
        hit("detail.delete")
        wait("delete.cancel")
        background()
        XCTAssertFalse(target("delete.confirm").exists)
        assertIdentity("octo-studio7")
        shot("interrupted")
    }

    func race(_ selectFirst: Bool) {
        launch("-demo", "library", "-removeOnRefresh", "-fixtureDelay", "4")
        XCUIDevice.shared.orientation = .landscapeLeft
        sleep(1)
        hit(first)
        assertIdentity("octo-studio1")
        if selectFirst { hit(second) }
        hit("list.refresh", dy: -21)
        if !selectFirst { hit(second) }
        assertIdentity("octo-studio7")
        XCTAssertFalse(wait("list.refresh").isEnabled)
        shot(selectFirst ? "landscape" : "refreshing")
        background()
        XCTAssertTrue(target(first).waitForNonExistence(timeout: 10))
        assertIdentity("octo-studio7")
        shot(selectFirst ? "selectRefresh" : "refreshSelect")
        XCUIDevice.shared.orientation = .portrait
        sleep(1)
        assertIdentity("octo-studio7")
        assertHidden()
        shot("rotated")
    }

    func testSelectRefresh() { race(true) }
    func testRefreshSelect() { race(false) }

    func testStaleConfirmation() {
        launch("-demo", "library", "-selected", "-removeOnRefresh", "-fixtureDelay", "3")
        if phone {
            XCUIDevice.shared.orientation = .landscapeLeft
            sleep(1)
        }
        assertIdentity("octo-studio1")
        hit("list.refresh")
        hit("detail.delete")
        wait("delete.cancel")
        shot("retiring")
        XCTAssertTrue(target("delete.cancel").waitForNonExistence(timeout: 8))
        XCTAssertFalse(target("detail.identity").exists)
        XCTAssertFalse(target(first).exists)
        hit(second)
        assertIdentity("octo-studio7")
        assertHidden()
        shot("remaining")
        XCUIDevice.shared.orientation = .portrait
    }

    func testWindow() {
        launch("-availability", "failed", "-frame", "360x420", "-fixtureDelay", "2")
        let retry = wait("availability.retry")
        let top = app.frame.midY - 210
        XCTAssertGreaterThanOrEqual(retry.frame.minY, top)
        XCTAssertLessThanOrEqual(retry.frame.maxY, top + 420)
        shot("minimum")
        hit("availability.retry", dy: 21)
        wait(statusID + "checking")
        assertUnavailable()
    }

    func testTabletKeyboard() throws {
        launch("-demo", "library", "-selected")
        try XCTSkipIf(phone, "The tablet holds the list and item together in portrait")
        let show = wait("detail.show")
        let original = show.frame
        let search = app.searchFields.firstMatch
        search.tap()
        search.typeText("git")
        shot("keyboard")
        assertIdentity("octo-studio1")
        XCTAssertTrue(show.isHittable)
        XCTAssertEqual(original.midY, show.frame.midY, accuracy: 2)
        hit(second)
        assertIdentity("octo-studio7")
        assertHidden()
    }

    func testHideDuringCopy() {
        launch("-demo", "library", "-selected", "-fixtureDelay", "3.5")
        hit("detail.show")
        hit("detail.copy")
        XCTAssertFalse(wait("detail.copy").isEnabled)
        XCTAssertTrue(wait("detail.show").isEnabled)
        shot("copyPending")
        hit("detail.show")
        assertHidden()
        sleep(4)
        assertHidden()
        shot("copyCancelled")
    }

    func testSingular() {
        launch("-demo", "library")
        hit("list.library")
        let one = wait("library.account.octo-studio10")
        XCTAssertEqual(one.value as? String, "1 item")
        one.tap()
        XCTAssertEqual(wait("list.count").label, "1 item")
        let field = app.searchFields.firstMatch
        field.tap()
        field.typeText("git")
        XCTAssertEqual(wait("list.count").label, "1 matching item")
        shot("singular")
    }
}
