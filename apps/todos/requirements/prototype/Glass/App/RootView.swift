import SwiftUI

/// Decision 007: three columns from 900pt, two with a Lists button from 700, a stack below.
/// Column proportions follow the approved iPad card, 270 : 390 : 372 of 1032.
struct RootView: View {
    let options: LaunchOptions
    @Environment(Board.self) private var board

    var body: some View {
        Group {
            if let frame = options.frame {
                layout
                    .frame(width: frame.width, height: frame.height)
                    .clipShape(.rect(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(.separator))
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(Color(.systemGroupedBackground))
            } else {
                layout
            }
        }
        .environment(\.entryStyle, options.entry)
        .environment(\.saveLatency, options.latency)
        .overlay(alignment: .topLeading) { if options.uitest { Diagnostics() } }
        // While the Lists sheet is up (700–899pt) it presents New List itself.
        .sheet(isPresented: Binding { board.newListPresented && !board.listsPresented }
               set: { board.newListPresented = $0 }) { NewListSheet() }
    }

    private var layout: some View {
        GeometryReader { geo in
            let w = geo.size.width
            if w >= 900 {
                ThreeColumns(width: w)
            } else if w >= 700 {
                TwoColumns(width: w)
            } else {
                PhoneStack()
            }
        }
    }
}

/// Pane widths measured on the approved iPad card at 1032pt. Both split layouts scale from them.
enum CardWidths {
    static let lists: CGFloat = 270, todos: CGFloat = 390, detail: CGFloat = 372
    static var total: CGFloat { lists + todos + detail }
}

enum Route: Hashable {
    case destination(Destination)
    case todo(TodoRef)
}

struct PhoneStack: View {
    @Environment(Board.self) private var board

    private var path: Binding<[Route]> {
        Binding {
            var p: [Route] = []
            if let s = board.selection {
                p.append(.destination(s))
                if let t = board.selectedTodo { p.append(.todo(t)) }
            }
            return p
        } set: { newPath in
            var dest: Destination?
            var todo: TodoRef?
            for route in newPath {
                switch route {
                case .destination(let d): dest = dest ?? d
                case .todo(let t): todo = todo ?? t
                }
            }
            // Any navigation (Back, opening a todo) ends composer focus; rotation does not.
            board.composerFocus = nil
            board.selection = dest
            board.selectedTodo = dest == nil ? nil : todo
        }
    }

    var body: some View {
        NavigationStack(path: path) {
            ListsView(docked: false)
                .navigationDestination(for: Route.self) { route in
                    switch route {
                    case .destination(let d): TodosView(destination: d, showsListsButton: false)
                    case .todo(let ref): DetailView(ref: ref)
                    }
                }
        }
    }
}

struct TwoColumns: View {
    let width: CGFloat
    @Environment(Board.self) private var board

    var body: some View {
        let todosWidth = (width * CardWidths.todos / (CardWidths.todos + CardWidths.detail)).rounded()
        HStack(spacing: 0) {
            NavigationStack {
                TodosView(destination: board.selection ?? .smart(.today), showsListsButton: true)
            }
            .frame(width: todosWidth)
            Divider()
            DetailColumn()
        }
        .sheet(isPresented: Bindable(board).listsPresented) {
            NavigationStack { ListsView(docked: false, dismissible: true) }
                .presentationDetents([.large])
        }
    }
}

struct ThreeColumns: View {
    let width: CGFloat
    @Environment(Board.self) private var board

    var body: some View {
        let lists = (width * CardWidths.lists / CardWidths.total).rounded()
        let todos = (width * CardWidths.todos / CardWidths.total).rounded()
        HStack(spacing: 0) {
            NavigationStack { ListsView(docked: true) }
                .frame(width: lists)
            Divider()
            NavigationStack {
                TodosView(destination: board.selection ?? .smart(.today), showsListsButton: false)
            }
            .frame(width: todos)
            Divider()
            DetailColumn()
        }
    }
}

struct DetailColumn: View {
    @Environment(Board.self) private var board

    var body: some View {
        NavigationStack {
            if let ref = board.selectedTodo, board.todo(ref) != nil {
                DetailView(ref: ref).id(ref)
            } else {
                ContentUnavailableView("No Todo Selected", systemImage: "checklist")
                    .navigationTitle("Todo")
                    .navigationBarTitleDisplayMode(.inline)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(Color(.systemGroupedBackground))
            }
        }
    }
}

/// Test-only readout (-uitest YES). Nearly transparent, never hit-testable.
struct Diagnostics: View {
    @Environment(Board.self) private var board
    var body: some View {
        Text("attempts=\(board.attempts) suppressed=\(board.suppressed) arrivals=\(board.arrivals) open=\(board.count(.smart(.all))) done=\(board.count(.smart(.completed)))")
            .font(.system(size: 4))
            .opacity(0.02)
            .allowsHitTesting(false)
            .accessibilityIdentifier("diagnostics")
    }
}

private struct EntryStyleKey: EnvironmentKey { static let defaultValue = LaunchOptions.Entry.floating }
private struct SaveLatencyKey: EnvironmentKey { static let defaultValue = 0.15 }

extension EnvironmentValues {
    var entryStyle: LaunchOptions.Entry {
        get { self[EntryStyleKey.self] }
        set { self[EntryStyleKey.self] = newValue }
    }
    var saveLatency: Double {
        get { self[SaveLatencyKey.self] }
        set { self[SaveLatencyKey.self] = newValue }
    }
}
