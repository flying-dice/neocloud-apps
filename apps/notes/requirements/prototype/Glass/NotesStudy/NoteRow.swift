import SwiftUI

struct NoteRow: View {
    @Bindable var store: Store
    let note: Note
    let showFolder: Bool
    /// Warm selection only where a detail column shows the selected note.
    let warm: Bool

    var body: some View {
        let on = warm && store.selected == note.id
        let shown = Note(id: note.id, text: store.text(for: note.id), folderID: note.folderID,
                         pinned: note.pinned, edited: note.edited, deletedAt: note.deletedAt)
        Button { store.open(note.id) } label: {
            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 6) {
                    Text(shown.title).font(.headline).lineLimit(1)
                    if note.pinned {
                        Image(systemName: "pin.fill").font(.caption).foregroundStyle(.tint)
                            .accessibilityHidden(true)
                    }
                }
                HStack(spacing: 6) {
                    Text(DateGroups.time(note.edited)).foregroundStyle(.primary)
                    Text(shown.preview).lineLimit(1)
                }
                .font(.subheadline).foregroundStyle(Color.rowSecondary)
                if showFolder, let f = store.folder(note.folderID) {
                    Label(f.name, systemImage: "folder")
                        .font(.subheadline).foregroundStyle(Color.rowSecondary).lineLimit(1)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .frame(minHeight: 44)
        .listRowBackground(on ? Color.warmSelection : nil)
        .accessibilityElement(children: .combine)
        .accessibilityValue(note.pinned ? "Pinned" : "")
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier("row.\(shown.title)")
    }
}

struct DateGroup { let title: String; let notes: [Note] }

enum DateGroups {
    static func make(_ notes: [Note], pinnedFirst: Bool) -> [DateGroup] {
        var out: [DateGroup] = []
        let pinned = pinnedFirst ? notes.filter(\.pinned) : []
        if !pinned.isEmpty { out.append(.init(title: "Pinned", notes: pinned)) }
        var order: [String] = []
        var map: [String: [Note]] = [:]
        for n in notes where !pinned.contains(n) {
            let t = title(n.edited)
            if map[t] == nil { order.append(t) }
            map[t, default: []].append(n)
        }
        return out + order.map { .init(title: $0, notes: map[$0]!) }
    }

    static func title(_ d: Date) -> String {
        let cal = Calendar.current
        let days = cal.dateComponents([.day], from: cal.startOfDay(for: d), to: cal.startOfDay(for: Clock.now)).day ?? 0
        switch days {
        case ..<1: return "Today"
        case 1: return "Yesterday"
        case 2...7: return "Previous 7 Days"
        case 8...30: return "Previous 30 Days"
        default:
            return cal.isDate(d, equalTo: Clock.now, toGranularity: .year)
                ? d.formatted(.dateTime.month(.wide)) : d.formatted(.dateTime.year())
        }
    }

    static func time(_ d: Date) -> String {
        switch title(d) {
        case "Today": d.formatted(date: .omitted, time: .shortened)
        case "Yesterday": "Yesterday"
        case "Previous 7 Days": d.formatted(.dateTime.weekday(.wide))
        default: d.formatted(date: .numeric, time: .omitted)
        }
    }
}
