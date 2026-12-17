import SwiftUI

extension Color {
    // The macOS host checks compile the model only, without these UIKit colours.
    #if canImport(UIKit)
    /// Shared NeoCloud control blue, both appearances.
    static let brand = Color(uiColor: UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 64/255, green: 156/255, blue: 1, alpha: 1)
            : UIColor(red: 0, green: 102/255, blue: 204/255, alpha: 1)
    })
    /// Proposed high-contrast failure tone.
    static let warning = Color(uiColor: UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 1, green: 0.58, blue: 0.55, alpha: 1)
            : UIColor(red: 0.68, green: 0.09, blue: 0.10, alpha: 1)
    })
    #endif
    static let dim = Color.primary.opacity(0.74)
    static let palette: [Color] = [.blue, .teal, .indigo, .purple]
}

struct Note: Identifiable, Equatable {
    var id = UUID()
    var title: String
    var body: String
    var bookmarked = false
    var changed: String
    var stamp: String
    var symbol: String
    var hue: Int
    var rank: Int
    var tint: Color { Color.palette[hue % Color.palette.count] }
}

enum Filter: Hashable { case all, bookmarked, tag(String) }
enum Pane: Hashable { case library, list, note }
enum Mode: String { case read = "Read", write = "Write" }
enum SaveState: Equatable { case saved, pending, saving, failed }
enum LoadState { case loaded, failed, loading }

enum Fixtures {
    static let launch = """
    A checklist for the small, quiet release. Keep the path from the first run to the release notes clear.

    ## Before we publish

    - [x] Run the release checklist
    - [ ] Review the first-run copy

    [[Navigation map]] #launch
    """

    static let navigation = """
    How the library, notes and detail fit together.

    ## Columns

    Three columns from 900 points, two from 700, and a stack below that. The note keeps its place whichever columns show.

    ```swift
    HStack(spacing: 0) {
        if wide { Library() }
        if !compact { NotesList() }
        NoteDetail() // [[not a link]] #not-a-tag
    }
    ```

    #design
    """

    static func notes() -> [Note] {
        [
            Note(title: "Launch brief", body: launch, bookmarked: true, changed: "Today at 10:24", stamp: "10:24", symbol: "doc.text", hue: 1, rank: 4),
            Note(title: "3 Dec 2026", body: "Decisions from the morning check-in.\n\nConfirm owners in the [[Launch brief]].\n\n#launch", changed: "Today at 09:16", stamp: "09:16", symbol: "calendar", hue: 1, rank: 3),
            Note(title: "Interview notes", body: "People need a faster route to the next decision.\n\nCarry the onboarding findings forward.\n\n[[Launch brief]] #research", changed: "Yesterday", stamp: "Yesterday", symbol: "quote.bubble", hue: 0, rank: 2),
            Note(title: "Navigation map", body: navigation, changed: "1 Dec 2026", stamp: "1 Dec 2026", symbol: "square.stack.3d.up", hue: 3, rank: 1),
        ]
    }
}
