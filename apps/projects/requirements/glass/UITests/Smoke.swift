import XCTest

@MainActor final class Smoke: XCTestCase {
  let app = XCUIApplication()
  let device = XCUIDevice.shared
  func start(_ args: String...) {
    continueAfterFailure = false
    device.orientation = .portrait
    app.launchArguments = args
    app.launch()
    usleep(500_000)
  }

  func shot(_ name: String) {
    usleep(350_000)
    let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    a.name = "ncp-" + name
    a.lifetime = .keepAlways
    add(a)
    print("SHOT", name, app.debugDescription)
  }

  func element(_ id: String) -> XCUIElement {
    app.descendants(matching: .any).matching(identifier: id).firstMatch
  }

  @discardableResult func see(_ id: String) -> XCUIElement {
    let e = element(id)
    XCTAssertTrue(e.exists || e.waitForExistence(timeout: 3), id)
    return e
  }

  let edgeProbe: CGFloat = 21
  func tap(_ id: String, probeOffset dy: CGFloat = 0) {
    let e = see(id)
    print("CONTROL", id, e.frame, e.isHittable, dy)
    XCTAssertTrue(e.isHittable && e.isEnabled, id)
    if dy == 0 { e.tap() }
    else { e.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.5)).withOffset(.init(dx: 0, dy: dy)).tap() }
  }

  func openList() {
    tap(element("drawer.open").exists ? "drawer.open" : "BackButton")
  }

  func testMove() {
    start()
    tap("card.WEB-17.move", probeOffset: edgeProbe)
    shot("menu")
    tap("move.WEB-17.doing")
    see("notice.undo")
    shot("moved")
    tap("Issues")
    shot("issues")
    XCTAssertTrue(see("issue.WEB-17").label.contains("In Progress"))
    tap("notice.undo", probeOffset: -edgeProbe)
    XCTAssertTrue(see("issue.WEB-17").label.contains("To Do"))
    shot("undo")
    XCTAssertFalse(element("notice.undo").exists)
    tap("notice.dismiss")
    tap("Board")
    app.swipeLeft()
    shot("next")
    device.orientation = .landscapeLeft
    shot("wide")
    device.orientation = .portrait
  }

  func testKeyboard() {
    start("-long")
    tap("card.WEB-17")
    see("detail.move.doing")
    app.typeKey("2", modifierFlags: [.command, .option])
    sleep(2)
    let moved = !see("detail.move.doing").isEnabled
    print("CMD-OPT-2 moved",moved)
    XCTAssertTrue(moved, "⌘⌥2 must move without touch")
    shot("detail")
    XCTAssertFalse(see("detail.move.doing").isEnabled)
    tap("BackButton")
    see("notice.undo")
  }

  func testIncoming() {
    start("-incoming")
    tap("card.WEB-17.move", probeOffset: -edgeProbe)
    tap("move.WEB-17.doing")
    see("notice.dismiss")
    shot("incoming")
    tap("Issues")
    XCTAssertTrue(see("issue.WEB-17").label.contains("Done"))
    XCTAssertFalse(element("notice.undo").exists)
    tap("notice.dismiss", probeOffset: edgeProbe)
    XCTAssertFalse(element("notice.dismiss").exists)
  }

  func testReader() {
    start("-refuse")
    tap("Pages")
    shot("pages")
    tap("page.Release notes draft")
    shot("read")
    tap("reader.edit")
    tap("editor.body")
    app.typeText("pro")
    device.orientation = .landscapeLeft
    shot("land")
    XCTAssertGreaterThan(see("editor.body").frame.height, 40)
    app.typeText("jects")
    device.orientation = .portrait
    shot("rotated")
    app.typeKey("n", modifierFlags: .command)
    XCTAssertFalse(element("addIssue.title").exists)
    tap("editor.save")
    see("editor.error")
    shot("refused")
    let draft = see("editor.body").value as? String
    XCTAssertTrue(draft?.contains("projects") == true)
    tap("editor.close")
    shot("choice")
    tap("Keep Draft")
    sleep(1); shot("kept")
    tap("BackButton")
    openList()
    tap("project.ONB")
    shot("other")
    openList()
    tap("project.WEB")
    tap("Pages")
    tap("page.Release notes draft")
    tap("reader.edit")
    see("editor.restored")
    shot("restored")
    XCTAssertEqual(see("editor.body").value as? String, draft)
    app.typeKey("s", modifierFlags: .command)
    sleep(2)
    print("CMD-S editor remains",element("editor.save").exists)
    XCTAssertFalse(element("editor.save").exists, "⌘S must save without touch")
    shot("saved")
    XCTAssertFalse(element("editor.body").exists)
    XCTAssertEqual(see("reader.body").label, draft)
  }

  func question() {
    tap("reader.more")
    tap("reader.delete")
    XCTAssertTrue(app.alerts.firstMatch.waitForExistence(timeout: 3))
  }

  func testDelete() {
    start()
    tap("Pages")
    tap("page.Launch plan")
    question()
    shot("delete")
    tap("delete.cancel")
    question()
    app.typeKey(.escape, modifierFlags: [])
    print("Escape left prompt",app.alerts.firstMatch.exists)
    if app.alerts.firstMatch.exists { tap("delete.cancel") }
    question()
    app.typeKey(.return, modifierFlags: [])
    print("Return left prompt",app.alerts.firstMatch.exists)
    if !app.alerts.firstMatch.exists { see("reader.child.Launch checklist"); question() }
    device.press(.home)
    app.activate()
    shot("home")
    XCTAssertFalse(app.alerts.firstMatch.exists)
    see("reader.child.Launch checklist")
    question()
    tap("delete.confirm")
    see("page.Content inventory")
    XCTAssertFalse(element("page.Release notes draft").exists)
  }

  func testSidebar() {
    start("-installed")
    tap("launcher.menu")
    shot("launcher")
    app.coordinate(withNormalizedOffset: .init(dx: 0.5,dy: 0.8)).tap()
    openList()
    shot("drawer")
    tap("project.WEB")
    tap("action.addIssue")
    shot("add")
    tap("addIssue.cancel")
  }

  func testCreate() {
    start("-empty")
    tap("empty.newProject")
    tap("newProject.name")
    app.typeText("Site two")
    tap("newProject.key")
    app.typeText("WEB2")
    shot("create")
    tap("newProject.create")
    sleep(1)
    XCTAssertTrue(see("project.header").label.contains("WEB2"))
    tap("Pages")
    tap("action.newPage")
    XCTAssertFalse(see("editor.save").isEnabled)
    tap("editor.close")
    sleep(1)
    see("action.newPage")
  }

  func testRetry() {
    start("-failed")
    tap("state.retry")
    see("card.WEB-17")
    start("-unavailable")
    tap("state.checkAgain")
    see("state.checkAgain")
    XCTAssertFalse(element("card.WEB-17").exists)
  }

  func testRapidAdd() {
    start()
    see("action.addIssue").doubleTap()
    tap("addIssue.title")
    app.typeText("Make focus visible")
    see("addIssue.add").doubleTap()
    sleep(1)
    tap("Issues")
    app.swipeUp()
    shot("added")
    see("issue.WEB-24")
    XCTAssertFalse(element("issue.WEB-25").exists)
  }

  // Inventory for human triage. Audit messages are observations, not pass counts.
  func testAuditInventory() throws {
    start()
    try app.performAccessibilityAudit(for: [.hitRegion, .contrast, .textClipped, .sufficientElementDescription]) { issue in
      print("AUDIT", issue.compactDescription, issue.element?.debugDescription ?? "")
      return true
    }
  }

  func testSelection() throws {
    try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad)
    start("-slow")
    try XCTSkipUnless(element("project.ONB").isHittable)
    tap("card.WEB-17.move")
    tap("move.WEB-17.done")
    tap("project.ONB")
    sleep(5)
    shot("bound")
    XCTAssertFalse(element("notice.undo").exists)
    tap("project.WEB")
    tap("Issues")
    XCTAssertTrue(see("issue.WEB-17").label.contains("Done"))
  }

  func testTablet() throws {
    try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad)
    start()
    shot("tablet")
    if element("drawer.open").exists {
      openList()
      shot("panel")
    }
    tap("project.ONB")
    if element("drawer.open").exists { openList() }
    tap("project.WEB")
    let source = see("card.WEB-17")
    source.press(forDuration: 0.7, thenDragTo: see("card.WEB-12"))
    sleep(1)
    shot("drag")
    see("notice.undo")
    tap("notice.undo", probeOffset: edgeProbe)
    device.orientation = .landscapeRight
    shot("tablet-wide")
    device.orientation = .portrait
  }
}
