// `-selftest`: the stories' rules, run on the model without a window. Prints PASS or FAIL per criterion, then quits
// (exit status 1 on any failure). Run: xcrun simctl launch --console <udid> dev.neocloud.notes.prototype -selftest
import Foundation

enum SelfTest {
    static func run() -> Bool {
        var failures = 0
        func check(_ name: String, _ ok: Bool) {
            print((ok ? "PASS " : "FAIL ") + name)
            if !ok { failures += 1 }
        }

        // 001 Browse notes
        var s = Store()
        check("001 title is the first non-blank line, at most 120 characters", Store.title("\n  \nShopping\nMilk") == "Shopping"
              && Store.title(String(repeating: "a", count: 200)).count == 120 && Store.title("  \n ") == "New Note")
        check("001 preview is the second non-blank line, or No additional text", Store.preview("A\n\nB\nC") == "B" && Store.preview("A") == "No additional text")
        let groups = s.groups(s.notes(in: .all)).map(\.title)
        check("001 Pinned first, then Today, Yesterday, Previous 7 Days, Previous 30 Days, month, year",
              groups.first == "Pinned" && groups.contains("Today") && groups.contains("Yesterday") && groups.contains("Previous 7 Days")
              && groups.contains("Previous 30 Days") && groups.last?.allSatisfy(\.isNumber) == true)
        let all = s.notes(in: .all)
        check("001 newest edit first", zip(all, all.dropFirst()).allSatisfy { $0.edited >= $1.edited })
        check("001 All Notes leaves out deleted notes", all.allSatisfy { $0.deleted == nil } && all.count == 13)
        check("001 a folder lists only its notes", s.notes(in: .folder(2)).allSatisfy { $0.folder == 2 })
        check("001 count reads 1 Note / N Notes", s.count(1) == "1 Note" && s.count(12) == "12 Notes")
        check("001 times: clock today, Yesterday, weekday, date", s.listTime(Date()).contains(":")
              && s.listTime(Date().addingTimeInterval(-86_400)) == "Yesterday" && s.listTime(Date().addingTimeInterval(-3 * 86_400)).hasSuffix("day")
              && s.listTime(Date().addingTimeInterval(-20 * 86_400)).contains("/"))

        // 002 Write a note
        s.place = .folder(3)
        let new = s.compose()
        check("002 a new note goes into the folder shown, open", s.note(new)?.folder == 3 && s.selection == new)
        s.place = .all
        check("002 from All Notes, into Notes", s.note(s.compose())?.folder == Store.firstFolder)
        s.place = .deleted
        check("002 no new note among the deleted", s.compose() == nil)
        let edited = s.note(1)!.edited
        s.edit(1, s.note(1)!.text)
        check("002 saving identical text keeps the edited time", s.note(1)!.edited == edited)
        s.edit(1, String(repeating: "x", count: 25_000))
        check("002 at most 20,000 characters", s.note(1)!.text.count == 20_000 && s.usage(s.note(1)!)?.contains("isn’t kept") == true)
        check("002 usage shown from 19,000", s.usage(s.note(13)!) == "19,240 of 20,000 characters" && s.usage(s.note(3)!) == nil)
        s = Store(); s.place = .all
        let blank = s.compose()!
        s.leave(blank)
        check("002 a blank note left is gone for good", s.note(blank) == nil)

        // 003 Find a note
        check("003 every word, any order, ignoring case", s.search("MILK shopping").map(\.id) == [1] && s.search("milk zebra").isEmpty)
        check("003 search ignores the folder shown and deleted notes", s.search("bay").isEmpty && s.search("listener").map(\.id) == [10])

        // 004 Pin a note
        let before = s.note(3)!.edited
        s.togglePin(3)
        check("004 pinning keeps the edited time", s.note(3)!.pinned && s.note(3)!.edited == before)
        s.delete(3)
        check("004 deleting unpins", s.note(3)!.pinned == false)
        s.togglePin(3)
        check("004 a deleted note can't be pinned", s.note(3)!.pinned == false)

        // 005 Folders
        check("005 a taken name is refused, ignoring case", s.nameProblem("work") == "The name “Work” is already taken. Please choose a different name.")
        check("005 All Notes and Recently Deleted are refused", s.nameProblem("all notes") != nil && s.nameProblem("Recently Deleted") != nil)
        check("005 a blank name is refused", s.nameProblem("   ") != nil)
        check("005 the long sample name fits in 60", Sample.longFolder.count <= Store.folderNameLimit && s.nameProblem(String(repeating: "a", count: 61)) != nil)
        let travel = s.addFolder("Travel")
        check("005 a new folder shows at once, empty, and opens", travel != nil && s.notes(in: .folder(travel!)).isEmpty && s.place == .folder(travel!))
        s.deleteFolder(Store.firstFolder)
        check("005 Notes can't be deleted", s.folder(Store.firstFolder) != nil)
        let workNotes = s.notesWithText(in: 2)
        let deletedBefore = s.notes(in: .deleted).count
        s.deleteFolder(2)
        check("005 deleting a folder sends its notes to Recently Deleted and shows All Notes",
              s.folder(2) == nil && s.notes(in: .deleted).count == deletedBefore + workNotes && s.place == .all)

        // 006 Move
        s = Store()
        let movedEdited = s.note(6)!.edited
        s.move(6, to: 4)
        check("006 moving keeps the edited time", s.note(6)!.folder == 4 && s.note(6)!.edited == movedEdited)
        s.move(20, to: 1)
        check("006 a deleted note can't be moved", s.note(20)!.folder == 2)

        // 007 Delete and recover
        s.togglePin(5)
        s.delete(5)
        check("007 delete moves to Recently Deleted, unpinned", s.note(5)!.deleted != nil && !s.note(5)!.pinned)
        s.undoDelete()
        check("007 Command-Z brings it back as it was", s.note(5)!.deleted == nil && s.note(5)!.pinned)
        s.deleteFolder(2)
        check("007 recovering to a gone folder goes to Notes", s.recover(20) == "Notes" && s.note(20)!.folder == 1)
        var old = Store()
        old.notes[old.notes.firstIndex { $0.id == 21 }!].deleted = Date().addingTimeInterval(-31 * 86_400)
        check("007 a note deleted over 30 days ago is gone", !old.notes(in: .deleted).contains { $0.id == 21 })
        old = Store(); let empty = old.compose()!; old.delete(empty)
        check("007 deleting a blank note removes it for good", old.note(empty) == nil)

        // 008 Delete forever
        s = Store()
        s.deleteForever(3)
        check("008 only a deleted note can be deleted forever", s.note(3) != nil)
        s.deleteForever(21)
        check("008 confirming removes it", s.note(21) == nil)

        print(failures == 0 ? "ALL PASS" : "\(failures) FAILED")
        return failures == 0
    }
}
