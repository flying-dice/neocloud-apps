import XCTest
@testable import SkillsStudy

@MainActor
final class StoreTests: XCTestCase {
    func store(refusals: Int = 0) -> Store { let s = Store(fixture: .populated); s.refusalsRemaining = refusals; return s }
    func skill(_ s: Store, _ n: String) -> Skill { s.skills.first { $0.name == n }! }
    func req(_ s: Store, _ n: String, _ path: String = "SKILL.md", _ text: String, token: UUID = UUID()) -> SaveRequest {
        let f = skill(s, n).files.first { $0.path == path }!
        return SaveRequest(token: token, skillID: skill(s, n).id, fileID: f.id, baseRevision: f.revision, text: text)
    }

    func testTagsNameSortedWithCountsAndSearchInTag() {
        let s = store()
        XCTAssertEqual(s.tagCounts.map(\.tag), ["quality", "release", "writing"])
        XCTAssertEqual(s.tagCounts.map(\.count), [2, 2, 2])
        s.choose(.tag("release")); s.query = "evidence"
        XCTAssertEqual(s.visible.map(\.name), ["release-check", "release-notes"])
    }

    func testRefusalSettlesTokenAndRetryNeedsNewToken() async {
        let s = store(refusals: 1); let r = req(s, "release-check", "checks.md", "x")
        if case .refused = await s.send(r) {} else { XCTFail("first save refused") }
        let replay = await s.send(r)
        XCTAssertEqual(replay, .ignored)
        let fresh = SaveRequest(token: UUID(), skillID: r.skillID, fileID: r.fileID, baseRevision: r.baseRevision, text: "x")
        let ok = await s.send(fresh)
        XCTAssertEqual(ok, .saved)
    }

    func testSuccessThenReplayAndChangedContentIgnored() {
        let s = store(); let r = req(s, "scratch", "SKILL.md", "a")
        XCTAssertEqual(s.apply(r), .saved)
        XCTAssertEqual(s.apply(r), .ignored)
        let changed = SaveRequest(token: r.token, skillID: r.skillID, fileID: r.fileID, baseRevision: 2, text: "evil")
        XCTAssertEqual(s.apply(changed), .ignored)
        XCTAssertEqual(skill(s, "scratch").main.text, "a")
    }

    func testStaleBaseRevisionRefused() {
        let s = store(); let old = req(s, "scratch", "SKILL.md", "old")
        XCTAssertEqual(s.apply(req(s, "scratch", "SKILL.md", "new")), .saved)
        if case .refused = s.apply(old) {} else { XCTFail() }
        XCTAssertEqual(skill(s, "scratch").main.text, "new")
    }

    func testEqualRevisionOnOtherFileUntouched() {
        let s = store(); let r = req(s, "release-check", "checks.md", "c")
        XCTAssertEqual(s.apply(r), .saved)
        XCTAssertEqual(skill(s, "release-check").files.first { $0.path == "rollout.md" }!.revision, 1)
        XCTAssertTrue(skill(s, "release-notes").main.text.contains("Release notes"))
    }

    func testSameNameSkillReplacement() {
        let s = store(); let late = req(s, "scratch", "SKILL.md", "late")
        s.deleteSkill(id: late.skillID)
        let newID = s.addSkill(name: "scratch", description: "")
        XCTAssertNotEqual(newID, late.skillID)
        XCTAssertEqual(s.apply(late), .refused("There is no such skill."))
        XCTAssertFalse(skill(s, "scratch").main.text.contains("late"))
    }

    func testSameNameFileReplacement() {
        let s = store(); let late = req(s, "release-check", "checks.md", "late")
        s.deleteFile(skillID: late.skillID, fileID: late.fileID)
        let newF = s.addFile(skillID: late.skillID, path: "checks.md")!
        XCTAssertEqual(s.apply(late), .refused("That file was removed."))
        XCTAssertEqual(s.file(late.skillID, newF)!.text, "")
    }

    func testEngineRejectsBlankMainAndOverLimit() {
        let s = store()
        if case .refused = s.apply(req(s, "scratch", "SKILL.md", "  \n")) {} else { XCTFail() }
        let big = String(repeating: "a", count: Rules.textLimit + 1)
        if case .refused = s.apply(req(s, "release-check", "checks.md", big)) {} else { XCTFail() }
    }

    func testTagEditRestoresAllAndClosesExcludedSkill() {
        let s = store(); s.choose(.tag("quality")); s.select(skill(s, "release-check").id)
        _ = s.apply(req(s, "release-check", "SKILL.md", "---\ndescription: x\ntags: [release]\n---\n"))
        XCTAssertNil(s.selectedSkillID)
        XCTAssertEqual(s.library, .tag("quality"))
        _ = s.apply(req(s, "review-changes", "SKILL.md", "---\ndescription: y\n---\n"))
        XCTAssertEqual(s.library, .all)
    }

    func testDeleteFileKeepsSkillAndRefusesMain() {
        let s = store(); let sk = skill(s, "release-check")
        XCTAssertFalse(s.deleteFile(skillID: sk.id, fileID: sk.main.id))
        XCTAssertTrue(s.deleteFile(skillID: sk.id, fileID: sk.others[0].id))
        XCTAssertFalse(s.deleteFile(skillID: sk.id, fileID: sk.others[0].id))
        XCTAssertEqual(skill(s, "release-check").files.count, 2)
    }

    func testDescriptionKeepsQuotesAndAddClearsFilter() {
        let s = store(); s.choose(.tag("quality")); s.query = "zzz"
        _ = s.addSkill(name: "quoted", description: #"Say "hi" and it's \ok"#)
        XCTAssertEqual(skill(s, "quoted").description, #"Say "hi" and it's \ok"#)
        XCTAssertEqual(s.library, .all); XCTAssertEqual(s.query, "")
        XCTAssertNotNil(Rules.pathError("", taken: []))
        XCTAssertNotNil(Rules.nameError("-bad", taken: []))
    }

    func testDescriptionStaysOneScalar() {
        let s = store()
        let value = "Quoted \"text\"\ntags: [unexpected]\n---"
        _ = s.addSkill(name: "sample", description: value)
        XCTAssertEqual(s.selected?.description, value)
        XCTAssertEqual(s.selected?.tags, [])
    }

    func testFilesOrderedMainFirst() {
        XCTAssertEqual(skill(store(), "release-check").ordered.map(\.path), ["SKILL.md", "checks.md", "rollout.md"])
    }
}
