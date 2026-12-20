import Foundation

/// Launch arguments select a deterministic starting state. Local fixtures only.
struct Fixture {
    let args = ProcessInfo.processInfo.arguments
    func has(_ flag: String) -> Bool { args.contains(flag) }

    var installed: Bool { has("-installed") }
    var mini360: Bool { has("-mini360") }

    static func sample() -> ([Folder], [Note]) {
        let work = Folder(id: UUID(), name: "Work")
        let personal = Folder(id: UUID(), name: "Personal")
        let home = Folder(id: UUID(), name: "Home")
        func at(_ days: Int, _ h: Int, _ m: Int) -> Date {
            let cal = Calendar.current
            let day = cal.date(byAdding: .day, value: -days, to: Clock.fixture)!
            return cal.date(bySettingHour: h, minute: m, second: 0, of: day)!
        }
        let notes = [
            Note(id: UUID(), text: "Launch demo notes\nThe first demo is about making a note in seconds. Keep the example simple enough to follow from the back of the room.\n\nStart with a blank note. Write a couple of lines, then pin the note and switch folders. Return to All Notes to check that it is still at the top.\n\nBring the tablet stand and a spare USB-C cable.", folderID: work.id, pinned: true, edited: at(0, 9, 12)),
            Note(id: UUID(), text: "Studio access\nThe side entrance opens at eight.", folderID: work.id, edited: at(0, 8, 40)),
            Note(id: UUID(), text: "Saturday market\nOats, figs and a small bunch of flowers.", folderID: personal.id, edited: at(0, 8, 18)),
            Note(id: UUID(), text: "Reading list\nStart with The Art of Noticing.", folderID: personal.id, edited: at(1, 19, 5)),
            Note(id: UUID(), text: "Table measurements\nThe opening is 112 cm across.", folderID: home.id, edited: at(1, 17, 30)),
            Note(id: UUID(), text: "Gift ideas\nThe blue ceramic bowl from the corner shop.", folderID: home.id, edited: at(2, 12, 0)),
            Note(id: UUID(), text: "Old parking code\n4471, expired last week.", folderID: home.id, edited: at(9, 10, 0), deletedAt: at(1, 10, 0)),
        ]
        return ([Folder(id: UUID(), name: "Notes"), work, personal, home], notes)
    }

    @MainActor func apply(to s: Store) {
        let (folders, notes) = Fixture.sample()
        s.folders = has("-empty") ? [folders[0]] : folders
        if has("-loading") { s.load = .loading; return }
        if has("-loadFail") { s.load = .failed; return }
        s.notes = has("-empty") ? [] : notes
        s.load = .ready
        s.phonePath = has("-folders") ? [] : [.list]
        s.slowSaves = has("-slow")
        let launch = notes[0].id
        if has("-deleted") {
            s.place = .deleted
            s.selected = notes.last!.id
            s.phonePath = [.list, .note(notes.last!.id)]
        } else if has("-editor") || has("-failed") {
            s.selected = launch
            s.phonePath = [.list, .note(launch)]
            if has("-editor") { s.pendingFocusNote = launch }
            if has("-failed") {
                s.drafts[launch] = notes[0].text + "\nConfirm the projector cable."
                s.save = .failed(launch)
            }
        } else if !has("-empty") {
            s.selected = launch
        }
    }
}
