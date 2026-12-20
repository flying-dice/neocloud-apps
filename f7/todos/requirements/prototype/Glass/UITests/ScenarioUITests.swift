import XCTest

/// Interaction scenarios from issue #2. Run on iPhone and iPad. Phone-only ones skip on iPad.
final class ScenarioUITests: TodosUITestCase {

    func testPhoneReturnEntryDueAndFlag() throws {
        try requirePhone()
        launch(["open": "today"])
        XCTAssertEqual(field.label, "New Todo in Personal · Today")
        type("Call the venue\n")
        XCTAssertTrue(row("Call the venue").waitForExistence(timeout: 5))
        XCTAssertTrue(app.keyboards.firstMatch.exists, "Return keeps the keyboard for the next todo")
        XCTAssertEqual(fieldText, "", "field is empty for the next todo")
        capture("entry-after-return")

        row("Call the venue").tap()
        let due = app.buttons["detailDue"], flag = app.switches["detailFlag"]
        XCTAssertTrue(due.waitForExistence(timeout: 5))
        XCTAssertTrue(dueText(due).contains("Today"), "Today's composer sets today")
        flag.coordinate(withNormalizedOffset: CGVector(dx: 0.92, dy: 0.5)).tap()
        XCTAssertEqual(flag.value as? String, "1")
        capture("detail-due-flag")
        backButton.tap()
        XCTAssertTrue(row("Call the venue").label.contains("Flagged"))
        XCTAssertTrue(row("Call the venue").label.contains("Due Today"))
    }

    /// The Due row's day, whether XCTest exposes it as label or value.
    private func dueText(_ e: XCUIElement) -> String { "\(e.label) \(e.value as? String ?? "")" }

    /// Story 005: the Due sheet saves a chosen day, Cancel keeps nothing, and Clear Date is staged.
    func testDueSheetSaveAndCancel() {
        launch(["open": "all", "detail": "Sort the toolbox"])
        let due = app.buttons["detailDue"], chosen = app.descendants(matching: .any)["dueChosen"]
        XCTAssertTrue(due.waitForExistence(timeout: 5))
        XCTAssertTrue(dueText(due).contains("None"), dueText(due))
        due.tap()
        app.buttons["due-Tomorrow"].tap()
        XCTAssertTrue(dueText(chosen).contains("Tomorrow"))
        capture("due-sheet")
        app.buttons["dueSave"].tap()
        XCTAssertTrue(due.waitForExistence(timeout: 5))
        XCTAssertTrue(dueText(due).contains("Tomorrow"), dueText(due))

        due.tap()
        app.buttons["due-Next Week"].tap()
        app.buttons["dueCancel"].tap()
        XCTAssertTrue(due.waitForExistence(timeout: 5))
        XCTAssertTrue(dueText(due).contains("Tomorrow"), "Cancel keeps nothing")

        due.tap()
        app.buttons["dueClear"].tap()
        XCTAssertTrue(dueText(chosen).contains("No date"), "Clear Date is staged")
        app.buttons["due-Today"].tap()
        XCTAssertTrue(dueText(chosen).contains("Today"), "a day can be chosen after clearing")
        app.buttons["dueClear"].tap()
        app.buttons["dueCancel"].tap()
        XCTAssertTrue(due.waitForExistence(timeout: 5))
        XCTAssertTrue(dueText(due).contains("Tomorrow"), "Clear then Cancel keeps the date")

        if isPhone && windowWidth < 700 { backButton.tap() }
        XCTAssertTrue(row("Sort the toolbox").waitForExistence(timeout: 5))
        XCTAssertTrue(row("Sort the toolbox").label.contains("Due Tomorrow"))
    }

    func testCompleteInTodayAndRestore() {
        launch(["open": "today"])
        let title = "Send the venue deposit"
        assertTarget(toggle(title))
        toggle(title).tap()
        XCTAssertTrue(row(title).waitForNonExistence(timeout: 5), "completed todos leave Today")
        XCTAssertEqual(diagnostic("done"), 2)
        open("smart-completed")
        XCTAssertTrue(row(title).waitForExistence(timeout: 5))
        capture("completed-route")
        toggle(title).tap()
        XCTAssertTrue(row(title).waitForNonExistence(timeout: 5))
        open("smart-today")
        XCTAssertTrue(row(title).waitForExistence(timeout: 5), "restored to Today")
    }

    func testNamedListDeleteCancelKeepsDraftAndCounts() {
        launch(["open": "list:Work"])
        type("Keep me")
        let before = diagnostics
        app.buttons["listMenu"].tap()
        app.buttons["Delete List"].tap()
        let alert = app.alerts["Delete “Work” and all its todos?"]
        XCTAssertTrue(alert.waitForExistence(timeout: 5), "the alert names the list")
        capture("list-delete-alert")
        XCTAssertEqual(alert.buttons.allElementsBoundByIndex.map(\.label).first, "Cancel", "Cancel leads")
        alert.buttons["Cancel"].tap()
        XCTAssertTrue(alert.waitForNonExistence(timeout: 5))
        XCTAssertEqual(fieldText, "Keep me")
        XCTAssertTrue(row("Review the rollout checklist").exists)
        XCTAssertEqual(diagnostics, before)
    }

    func testAgentArrivalDuringEditing() {
        launch(["open": "today", "detail": "Review the rollout checklist",
                "agent": "complete:Send the venue deposit@12,arrive@12"])
        let original = "Review the rollout checklist"
        let titleField = detailTitleField
        XCTAssertTrue(titleField.waitForExistence(timeout: 5))
        XCTAssertEqual(titleField.value as? String, original)
        titleField.tap()
        titleField.typeText(" now")
        let typed = titleField.value as? String ?? ""
        XCTAssertTrue(typed.contains(" now"), typed)
        XCTAssertEqual(typed.count, original.count + 4)
        XCTAssertEqual(diagnostic("arrivals"), 0, "editing started before any agent change")
        waitFor("arrivals", atLeast: 2)
        XCTAssertEqual(titleField.value as? String, typed, "the edit is untouched by the agent")
        XCTAssertTrue(app.keyboards.firstMatch.exists, "editing is not interrupted")
        capture("agent-during-edit")
        if isPhone && windowWidth < 700 { backButton.tap() }
        XCTAssertTrue(row(typed).waitForExistence(timeout: 5))
        XCTAssertFalse(row("Send the venue deposit").exists)
        XCTAssertEqual(diagnostic("done"), 2)
    }

    private var detailTitleField: XCUIElement {
        app.textViews["detailTitle"].exists ? app.textViews["detailTitle"] : app.textFields["detailTitle"]
    }

    /// Barricade regression. Opening a todo mid-draft ends entry, so rotating does not refocus the composer.
    func testOpenTodoFromDraftThenRotate() throws {
        try requirePhone()
        launch(["open": "today"])
        type("Draft")
        row("Review the rollout checklist").tap()
        XCTAssertTrue(detailTitleField.waitForExistence(timeout: 5))
        XCUIDevice.shared.orientation = .landscapeLeft
        settle()
        capture("detail-after-draft-rotated")
        XCTAssertFalse(app.keyboards.firstMatch.exists, "the composer is not refocused")
        XCTAssertEqual(detailTitleField.value as? String, "Review the rollout checklist")
        XCTAssertEqual(fieldText, "Draft", "the draft is kept")
    }

    /// Barricade regression. A blank title is restored on blur and its message stays.
    func testBlankTitleRestoredWithMessage() {
        let title = "Sort the toolbox"
        launch(["open": "all", "detail": title])
        let titleField = detailTitleField
        XCTAssertTrue(titleField.waitForExistence(timeout: 5))
        // Tap at the trailing end so deletes start from the end of the short title.
        titleField.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5)).tap()
        titleField.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: title.count + 4))
        let cleared = titleField.value as? String ?? ""
        XCTAssertTrue(cleared.isEmpty || cleared == "Title", "cleared, showing at most the prompt: \(cleared)")
        if app.textViews["detailNotes"].exists {
            app.textViews["detailNotes"].tap()
        } else {
            app.textFields["detailNotes"].tap()
        }
        XCTAssertEqual(titleField.value as? String, title, "the old title comes back")
        XCTAssertTrue(app.staticTexts["A todo needs a title."].waitForExistence(timeout: 3), "the reason stays")
        capture("blank-title-restored")
    }

    func testRapidDuplicateSubmissions() {
        launch(["open": "all", "latency": "2"])
        type("Once")
        addButton.tap(); addButton.tap(); addButton.tap()
        XCTAssertEqual(diagnostic("attempts"), 3, "every tap is counted")
        XCTAssertEqual(diagnostic("suppressed"), 2, "duplicates are suppressed")
        XCTAssertTrue(row("Once").waitForExistence(timeout: 6))
        XCTAssertEqual(app.buttons.matching(identifier: "row-Once").count, 1)
    }

    /// Story 009: Retry clears the banner and keeps the text. Adding is an explicit second step.
    func testSaveFailureRetry() {
        launch(["open": "today", "failSaves": "1"])
        type("Pay rent\n")
        let retry = app.buttons["retry"]
        XCTAssertTrue(retry.waitForExistence(timeout: 5))
        XCTAssertTrue(retry.isHittable, "Retry is visible above the todos")
        XCTAssertEqual(fieldText, "Pay rent", "a failed save keeps the draft")
        capture("save-failure")
        assertTarget(retry)
        retry.tap()
        XCTAssertTrue(retry.waitForNonExistence(timeout: 5))
        XCTAssertFalse(row("Pay rent").exists, "Retry does not submit")
        XCTAssertEqual(fieldText, "Pay rent")
        addButton.tap()
        XCTAssertTrue(row("Pay rent").waitForExistence(timeout: 5))
    }

    /// Story 006: Undo Delete stays past 10 seconds, restores, and can be dismissed.
    func testDeleteAndUndo() {
        launch(["open": "today", "detail": "Review the rollout checklist"])
        let delete = app.buttons["detailDelete"]
        XCTAssertTrue(delete.waitForExistence(timeout: 5))
        assertTarget(delete)
        delete.tap()
        let undo = app.buttons["undo"], dismiss = app.buttons["dismissUndo"]
        XCTAssertTrue(undo.waitForExistence(timeout: 5))
        XCTAssertEqual(undo.label, "Undo Delete")
        XCTAssertFalse(row("Review the rollout checklist").exists)
        capture("undo-offer")
        assertTarget(undo)
        assertTarget(dismiss)
        sleep(11)
        XCTAssertTrue(undo.exists, "the offer stays at least 10 seconds")
        undo.tap()
        XCTAssertTrue(row("Review the rollout checklist").waitForExistence(timeout: 5))
        XCTAssertFalse(undo.exists)

        row("Send the venue deposit").tap()
        XCTAssertTrue(delete.waitForExistence(timeout: 5))
        delete.tap()
        XCTAssertTrue(dismiss.waitForExistence(timeout: 5))
        dismiss.tap()
        XCTAssertTrue(undo.waitForNonExistence(timeout: 5))
        XCTAssertFalse(row("Send the venue deposit").exists)
    }

    func testFocusAfterBack() throws {
        try requirePhone()
        launch(["open": "today"])
        type("Draft")
        assertTarget(backButton)
        backButton.tap()
        XCTAssertTrue(app.buttons["smart-today"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.keyboards.firstMatch.exists, "Back ends entry")
        XCTAssertFalse(app.navigationBars["Lists"].buttons["BackButton"].exists, "the root omits Back")
        open("smart-all")
        XCTAssertEqual(fieldText, "", "drafts are per destination")
        open("smart-today")
        XCTAssertEqual(fieldText, "Draft", "the Today draft is kept")
        XCTAssertFalse(app.keyboards.firstMatch.exists, "focus is not forced on return")
    }

    func testRotateMidTyping() throws {
        try requirePhone()
        launch(["open": "today"])
        type("Half typed")
        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        XCTAssertEqual(fieldText, "Half typed")
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3), "focus survives rotation")
        capture("rotated-typing")
        XCUIDevice.shared.orientation = .portrait
        XCTAssertEqual(fieldText, "Half typed")
        field.typeText(" done\n")
        XCTAssertTrue(row("Half typed done").waitForExistence(timeout: 5))
    }

    /// Story 007 at 700–899pt. New List opens from the Lists sheet and selects the new list.
    func testNewListFromListsSheetAfterRotation() throws {
        try requirePhone()
        launch(["open": "today"])
        // Let the compact Today stack finish launching before rotating.
        XCTAssertTrue(app.navigationBars["Today"].waitForExistence(timeout: 10), "compact Today shown")
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        XCTAssertEqual(field.label, "New Todo in Personal · Today")
        print("compact Today entry settled frame \(settledFrame(field))")
        XCUIDevice.shared.orientation = .landscapeLeft
        settle()
        let lists = app.buttons["listsButton"]
        XCTAssertTrue(lists.waitForExistence(timeout: 5))
        settledFrame(lists)
        lists.tap()
        let newList = app.buttons["newList"]
        XCTAssertTrue(newList.waitForExistence(timeout: 5))
        settledFrame(newList)
        newList.tap()
        let name = app.textFields["listName"]
        XCTAssertTrue(name.waitForExistence(timeout: 5))
        name.tap()
        name.typeText("Travel")
        capture("new-list-from-sheet")
        app.buttons["addList"].tap()
        XCTAssertTrue(app.navigationBars["Travel"].waitForExistence(timeout: 5), "the new list is shown")
        XCTAssertEqual(field.label, "New Todo in Travel")
    }

    func testScrolledRowStaysPutThroughTwoArrivals() {
        launch(["open": "all", "board": "long", "agent": "arrive@14,arrive@17"])
        let first = row("Send the venue deposit")
        XCTAssertTrue(first.waitForExistence(timeout: 5))
        // The todos collection, not the Lists sidebar on iPad.
        let list = app.collectionViews.containing(.button, identifier: "row-Send the venue deposit").firstMatch
        let startY = settledFrame(first).minY
        // Item 12 where it starts off screen (phone), else the first item that does (tall iPad).
        func visible(_ e: XCUIElement) -> Bool { e.exists && e.isHittable }
        guard let name = (12...30).map({ "Item \($0)" }).first(where: { !visible(row($0)) }) else {
            return XCTFail("every item is already visible, nothing to scroll")
        }
        let anchor = row(name)
        for _ in 0..<8 where !visible(anchor) { list.swipeUp(velocity: .slow) }
        XCTAssertTrue(visible(anchor), "\(name) scrolled into view")
        XCTAssertTrue(!first.exists || first.frame.minY < startY - 100, "the list really scrolled")
        XCTAssertEqual(diagnostic("arrivals"), 0, "no arrival before the anchor is recorded")
        let y = settledFrame(anchor).minY
        print("anchor \(name) y=\(y) before arrivals")
        waitFor("arrivals", atLeast: 1)
        print("anchor \(name) y=\(anchor.frame.minY) after arrival 1")
        XCTAssertEqual(anchor.frame.minY, y, accuracy: 0.5)
        waitFor("arrivals", atLeast: 2)
        print("anchor \(name) y=\(anchor.frame.minY) after arrival 2")
        XCTAssertEqual(anchor.frame.minY, y, accuracy: 0.5)
        capture("scroll-after-arrivals")
    }

    /// Hit Back and New List 21pt off centre in all four directions.
    func testToolbarTargetsAcceptOffCentreTaps() {
        launch(["open": isPhone ? "today" : "all"])
        let offsets = [CGVector(dx: 21, dy: 0), CGVector(dx: -21, dy: 0), CGVector(dx: 0, dy: 21), CGVector(dx: 0, dy: -21)]
        for offset in offsets {
            if isPhone && windowWidth < 700 {
                let back = backButton
                assertTarget(back)
                print("tap Back frame \(back.frame) offset \(offset)")
                back.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(offset).tap()
                XCTAssertTrue(app.buttons["smart-today"].waitForExistence(timeout: 5), "Back at \(offset)")
            }
            let newList = app.buttons["newList"].firstMatch
            if !newList.exists, app.buttons["listsButton"].exists { app.buttons["listsButton"].tap() }
            XCTAssertTrue(newList.waitForExistence(timeout: 5))
            assertTarget(newList)
            print("tap New List frame \(newList.frame) offset \(offset)")
            newList.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(offset).tap()
            XCTAssertTrue(app.navigationBars["New List"].waitForExistence(timeout: 5), "New List at \(offset)")
            app.navigationBars["New List"].buttons["Cancel"].tap()
            XCTAssertTrue(app.navigationBars["New List"].waitForNonExistence(timeout: 5))
            if isPhone && windowWidth < 700 { app.buttons["smart-today"].tap() }
            if app.buttons["Close"].exists { app.buttons["Close"].tap() }
        }
    }
}
