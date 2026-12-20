// The graph (stories/014), a place of its own in the notes' column (decisions/005): each note a point, each linked pair
// one line, on a white rounded card on the grey ground, with how many notes and links there are. It fits the column,
// never scrolling sideways, and is laid out the same every time (Rules.layout). Choosing a point opens its note; the
// open note is ringed.
import SwiftUI

struct GraphView: View {
    @Environment(Store.self) private var store
    /// The window shows the note beside it (an iPad): New Note sits top right of the note's panel (rule 20).
    var wide = false

    var body: some View {
        let notes = store.notebookNotes
        let edges = store.edges
        let layout = Rules.layout(notes, edges: edges)
        VStack(spacing: 0) {
            if notes.isEmpty {
                ContentUnavailableView("No Notes", systemImage: "map",
                                       description: Text("Each note will be a point here, and each link between two notes a line."))
            } else {
                Text("\(notes.count) notes · \(edges.count) links").font(.footnote).foregroundStyle(.secondary)
                    .padding(.top, 12).padding(.bottom, 8)
                GeometryReader { geometry in
                    let inset: CGFloat = 52
                    let size = CGSize(width: geometry.size.width - inset * 2, height: geometry.size.height - inset * 2)
                    let point = { (id: Int) -> CGPoint in
                        let p = layout[id] ?? (0.5, 0.5)
                        return CGPoint(x: inset + p.x * size.width, y: inset + p.y * size.height)
                    }
                    ZStack(alignment: .topLeading) {
                        Path { path in
                            for (a, b) in edges { path.move(to: point(a)); path.addLine(to: point(b)) }
                        }
                        .stroke(Color(.systemGray), lineWidth: 1)   // 3.3:1 on the light card, 5:1 on the dark (graphics need 3:1)
                        ForEach(notes) { note in
                            let open = note.id == store.selection
                            Button { store.open(note.id) } label: {
                                VStack(spacing: 4) {
                                    Circle().fill(open ? Color.accentColor : Color(.systemGray))
                                        .frame(width: 12, height: 12)
                                        .overlay { if open { Circle().stroke(Color.accentColor, lineWidth: 2).frame(width: 22, height: 22) } }
                                        .frame(width: 22, height: 22)
                                    Text(note.title).font(.caption2).foregroundStyle(open ? Color.accentColor : Color.primary)
                                        .lineLimit(1).truncationMode(.tail).frame(maxWidth: 96)
                                }
                                .frame(width: 96)
                                .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                            .position(x: point(note.id).x, y: point(note.id).y + 9)
                            .accessibilityLabel(note.title)
                            .accessibilityAddTraits(open ? .isSelected : [])
                        }
                    }
                }
                .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                .padding(.horizontal, 16).padding(.bottom, 16)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Graph")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if !wide {
                ToolbarItem(placement: .primaryAction) {
                    Button { store.newNote() } label: { Label("New Note", systemImage: "square.and.pencil") }
                }
            }
        }
    }
}
