// The sessions a window holds, as iOS 18 Messages lists conversations (decisions/001): each with its picture, its title
// and the time it last printed on one line, and beneath it the last line it printed, or why it has stopped.
import SwiftUI

struct SessionListView: View {
    @Environment(Store.self) private var store
    /// The window shows the session beside the list (an iPad): New Session then sits top right of the session's panel,
    /// not here (STYLE-GUIDE rule 20). The list's own column reports a compact width there, so RootView says.
    var wide = false
    /// Ending a running shell asks first (story 016): the session waiting on the answer.
    @State private var ending: Int?

    var body: some View {
        @Bindable var store = store
        // A plain list, edge to edge, as Messages lists conversations (rule 10's list of people and conversations).
        List(selection: $store.selection) {
            ForEach(store.sessions) { session in
                SessionRow(session: session)
                    .tag(session.id)
                    .accessibilityIdentifier("session-\(session.id)")
                    // The bar ends cleanly (rule 2): no separator over the first row, as Messages and Mail.
                    .listRowSeparator(session.id == store.sessions.first?.id ? .hidden : .automatic, edges: .top)
                    // Messages' trailing swipe, named for what it does here (story 019).
                    .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                        Button { end(session) } label: { Label("End", systemImage: "xmark.circle") }.tint(.red)
                    }
                    .contextMenu {
                        Button(role: .destructive) { end(session) } label: { Label("End Session", systemImage: "xmark.circle") }
                    }
            }
        }
        .listStyle(.plain)
        .overlay {
            // iPad: the session's panel says it ("No Session Open"), so the list doesn't say it twice.
            if store.sessions.isEmpty, !wide {
                ContentUnavailableView("No Sessions", systemImage: "apple.terminal",
                                       description: Text("Sessions you start appear here."))
            }
        }
        .navigationTitle("Sessions")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            // iPhone: the primary action top right of the list (rule 4). iPad: in the session's bar (rule 20).
            if !wide {
                ToolbarItem(placement: .primaryAction) {
                    Button { store.newSession() } label: { Label("New Session", systemImage: "plus") }
                        .keyboardShortcut("n")
                }
            }
        }
        .endSessionAlert(ending: $ending)
    }

    private func end(_ session: Session) {
        if session.state.isLive { ending = session.id } else { store.end(session.id) }
    }
}

/// One session: its picture, title and time, then the last line it printed, or its status when it isn't running.
struct SessionRow: View {
    let session: Session

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            SessionPicture(live: session.state.isLive)
            VStack(alignment: .leading, spacing: 2) {
                HStack(alignment: .firstTextBaseline) {
                    // Cut in the middle, so the folder that tells sessions apart stays (decisions/008); the time
                    // keeps its own width and the title has the rest.
                    SessionTitle(title: session.title, font: .body.weight(.semibold))
                    Spacer(minLength: 8)
                    Text(session.lastOutput, format: .dateTime.hour().minute())
                        .font(.subheadline).foregroundStyle(.secondary)
                        .fixedSize()
                }
                // Story 005: which have ended is readable without opening them; story 013: what each last printed.
                Group {
                    if session.state == .running, !session.lastLine.isEmpty {
                        Text(session.lastLine).font(.system(.subheadline, design: .monospaced))
                    } else {
                        Text(session.state.word).font(.subheadline)
                    }
                }
                .foregroundStyle(.secondary)
                .lineLimit(1)
            }
        }
        .padding(.vertical, 4)
        .accessibilityElement(children: .combine)
    }
}

/// A session's picture: the terminal symbol on a tile, filled while its shell is live and grey once it has ended. The
/// row's second line says the same in words, so the colour is never the only sign.
struct SessionPicture: View {
    let live: Bool

    var body: some View {
        Image(systemName: "apple.terminal.fill")
            .font(.system(size: 19, weight: .medium))
            .foregroundStyle(.white)
            .frame(width: 40, height: 40)
            .background(live ? Color.accentColor : Color(.systemGray), in: RoundedRectangle(cornerRadius: 9, style: .continuous))
            .accessibilityHidden(true)
    }
}

extension View {
    /// "End this session?" (story 016, decisions/007): an alert, so Cancel is the default answer and Return keeps the
    /// shell; End Session in red.
    func endSessionAlert(ending: Binding<Int?>) -> some View { modifier(EndSessionAlert(ending: ending)) }
}

private struct EndSessionAlert: ViewModifier {
    @Environment(Store.self) private var store
    @Binding var ending: Int?

    func body(content: Content) -> some View {
        content.alert("End this session?", isPresented: Binding(get: { ending != nil }, set: { if !$0 { ending = nil } })) {
            Button("Cancel", role: .cancel) { ending = nil }
            Button("End Session", role: .destructive) { if let id = ending { store.end(id) }; ending = nil }
        } message: {
            Text("The shell and whatever it is running will stop.")
        }
    }
}
