// The open session: its output on the page's own ground (decisions/002), typing to its shell, the keys a touch keyboard
// lacks on top of the keyboard (decisions/003), and, when the shell isn't simply running, one sentence where the typing
// happens (decisions/004).
import SwiftUI

struct SessionView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Binding var launch: Launch

    var body: some View {
        if let session = store.session(store.selection) {
            TerminalScreen(session: session, launch: $launch).id(session.id)
        } else {
            ContentUnavailableView("No Session Open", systemImage: "apple.terminal",
                                   description: Text(store.sessions.isEmpty ? "Start a new session to get a shell." : "Choose a session from the list."))
                .navigationTitle("")
                .navigationBarTitleDisplayMode(.inline)
                // iPad: New Session top right of the rightmost panel, with or without a session open (rule 20).
                .toolbar {
                    if sizeClass == .regular {
                        ToolbarItem(placement: .primaryAction) { NewSessionButton() }
                    }
                }
        }
    }
}

struct NewSessionButton: View {
    @Environment(Store.self) private var store
    var body: some View {
        Button { store.newSession() } label: { Label("New Session", systemImage: "plus") }
            .keyboardShortcut("n")
    }
}

struct TerminalScreen: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion
    let session: Session
    @Binding var launch: Launch

    @FocusState private var typing: Bool
    @State private var input = ""
    /// Ctrl waits for the next key (story 011).
    @State private var control = false
    @State private var ending: Int?
    @State private var showingInfo = false
    @State private var pasting: String?
    @State private var atLatest = true
    /// Something is selected in the output, so Copy is offered (story 010). The prototype draws no selection of its
    /// own; the system's text selection copies.
    @State private var selected = false

    @ScaledMetric(relativeTo: .footnote) private var fontSize: CGFloat = 13
    @ScaledMetric(relativeTo: .footnote) private var lineHeight: CGFloat = 18

    var body: some View {
        Group {
            if case .failed = session.state {
                // A start that failed leaves no output: an empty page that says why, and Try Again (story 006).
                ContentUnavailableView {
                    Label("Couldn’t Start the Shell", systemImage: "exclamationmark.triangle")
                } description: {
                    Text(session.state.sentence ?? "")
                } actions: {
                    Button("Try Again") { store.restart(session.id) }.buttonStyle(.bordered)
                }
            } else {
                output
            }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            if session.state.sentence != nil, !isFailed { StatusStrip(state: session.state) { store.restart(session.id) } }
        }
        .navigationBarTitleDisplayMode(.inline)
        // iPhone: the back button is a chevron alone, as Messages' is, so the session's title has the room. Only on
        // iPhone: on iPad the editor role moves the title to the leading edge, and the house title is centred (rule 1).
        .toolbarRole(sizeClass == .compact ? .editor : .automatic)
        .toolbar { bar }
        .toolbar {
            // The keys a touch keyboard lacks, on top of the keyboard while typing (decisions/003, story 011).
            ToolbarItemGroup(placement: .keyboard) {
                if session.state.isLive { KeyBar(control: $control) }
            }
        }
        .endSessionAlert(ending: $ending)
        // Story 017: several lines ask first; one never does.
        .alert("Paste \(Rules.lineCount(pasting ?? "")) lines?", isPresented: Binding(get: { pasting != nil }, set: { if !$0 { pasting = nil } })) {
            Button("Cancel", role: .cancel) { pasting = nil }
            Button("Paste") { type(pasting ?? ""); pasting = nil }
        } message: {
            Text("The shell runs each line as soon as it arrives.")
        }
        .sheet(isPresented: $showingInfo) { SessionInfoView(session: session) }
        // Launch arguments (TerminalApp.swift) arrive once the window is up.
        .onChange(of: launch.typing, initial: true) { _, on in if on, session.state.isLive { typing = true; launch.typing = false } }
        .onChange(of: launch.info, initial: true) { _, on in if on { showingInfo = true; launch.info = false } }
        .onChange(of: launch.paste, initial: true) { _, on in if on { pasting = Sample.paste; launch.paste = false } }
    }

    private var isFailed: Bool { if case .failed = session.state { true } else { false } }

    @ToolbarContentBuilder private var bar: some ToolbarContent {
        // The title, small and centred (rule 1), cut in the middle when it doesn't fit (decisions/008): a shell's title
        // is user@host: folder, and the folder at its end is what tells sessions apart, as Files keeps a name's end.
        // It is the bar's only title: a .navigationTitle beside it would put the title in the accessibility tree twice
        // (measured with spec:extract), so the drawn text is the heading VoiceOver reads.
        ToolbarItem(placement: .principal) { SessionTitle(title: session.title, font: .headline).accessibilityAddTraits(.isHeader) }
        if sizeClass == .regular, let toggle = expansion.toggle {
            // As iPadOS Notes: give the session the whole window, and bring the list back (story 020).
            ToolbarItem(placement: .topBarLeading) {
                Button(action: toggle) {
                    Label(expansion.expanded ? "Exit Full Screen" : "Full Screen",
                          systemImage: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                }
            }
        }
        ToolbarItemGroup(placement: .primaryAction) {
            // ⋯ holds the rest (rule 4): copy and paste (story 010), what the session runs in (story 014), and ending it
            // (story 019). Each has a hardware-keyboard shortcut (story 002).
            Menu {
                Section {
                    Button { selected = false } label: { Label("Copy", systemImage: "doc.on.doc") }
                        .keyboardShortcut("c").disabled(!selected)
                    Button { paste(Sample.paste) } label: { Label("Paste", systemImage: "doc.on.clipboard") }
                        .keyboardShortcut("v").disabled(!session.state.isLive)
                }
                Button { showingInfo = true } label: { Label("Session Info", systemImage: "info.circle") }
                    .keyboardShortcut("i")
                Section {
                    Button(role: .destructive) { end() } label: { Label("End Session", systemImage: "xmark.circle") }
                        .keyboardShortcut("w")
                }
            } label: { Label("More", systemImage: "ellipsis.circle") }
            // iPad: New Session is the outermost item of the rightmost panel (rule 20).
            if sizeClass == .regular { NewSessionButton() }
        }
    }

    private var output: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(session.lines) { line in
                        Text(attributed(line, cursor: line.id == session.lines.last?.id && session.state.isLive))
                            .font(.system(size: fontSize, design: .monospaced))
                            .frame(maxWidth: .infinity, minHeight: lineHeight, alignment: .leading)
                            .id(line.id)
                    }
                }
                .textSelection(.enabled)
                .padding(.horizontal, 8).padding(.vertical, 6)
            }
            // Output starts at the top, as in any terminal, and opens on its newest line once it fills the page.
            .defaultScrollAnchor(.top, for: .alignment)
            .defaultScrollAnchor(.bottom, for: .initialOffset)
            .defaultScrollAnchor(.bottom, for: .sizeChanges)
            // The output as one element for assistive technology; its lines are text the shell drew, not controls.
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Terminal output")
            .accessibilityValue(session.lines.suffix(3).map(\.text).joined(separator: "\n"))
            .onScrollGeometryChange(for: Bool.self) { geometry in
                geometry.visibleRect.maxY >= geometry.contentSize.height - 4
            } action: { _, latest in atLatest = latest }
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size in
                // Story 004: the shell is told the columns and rows that fit, whenever the room changes.
                let fit = Rules.size(width: size.width - 16, height: size.height - 12, cell: (fontSize * 0.6021, lineHeight))
                store.update(session.id) { $0.columns = fit.columns; $0.rows = fit.rows }
            }
            .contentShape(Rectangle())
            .onTapGesture { if session.state.isLive { typing = true } }
            // Story 003: back to the newest line in one step, while scrolled back.
            .overlay(alignment: .bottomTrailing) {
                if !atLatest, let last = session.lines.last?.id {
                    Button { withAnimation { proxy.scrollTo(last, anchor: .bottom) } } label: {
                        Image(systemName: "arrow.down")
                            .font(.system(size: 17, weight: .semibold))
                            .frame(width: 44, height: 44)
                            .background(Color(uiColor: .solidBar), in: Circle())
                            .overlay(Circle().strokeBorder(Color(.separator), lineWidth: 0.5))
                    }
                    .accessibilityLabel("Scroll to Latest")
                    .padding(16)
                }
            }
            .background {
                // The shell's input: a text field with no look of its own, as a web terminal's hidden text area.
                TextField("", text: $input)
                    .focused($typing)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .keyboardType(.asciiCapable)
                    .opacity(0.011)
                    .frame(width: 1, height: 1)
                    .accessibilityLabel("Terminal input")
                    .onChange(of: input) { _, text in if !text.isEmpty { type(text); input = "" } }
                    .onSubmit { type("\n"); typing = true }
            }
            .onChange(of: launch.scrolled, initial: true) { _, scrolled in
                if scrolled, let first = session.lines.first?.id {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { proxy.scrollTo(first, anchor: .top); launch.scrolled = false }
                }
            }
        }
    }

    /// The line as the shell coloured it, with the steady block cursor at the end of the last line while a shell runs.
    private func attributed(_ line: Line, cursor: Bool) -> AttributedString {
        var out = AttributedString()
        for span in line.spans {
            var piece = AttributedString(span.text)
            if let color = span.color { piece.foregroundColor = Palette.color(color) }
            if span.bold { piece.font = .system(size: fontSize, weight: .semibold, design: .monospaced) }
            out += piece
        }
        if cursor {
            var block = AttributedString(" ")
            block.backgroundColor = Color.primary
            out += block
        }
        return out
    }

    private func type(_ text: String) {
        guard session.state.isLive else { return }
        // The prototype echoes what is typed onto the prompt line; Return gives a new prompt. A held Ctrl applies to the
        // next key only (story 011).
        control = false
        store.update(session.id) { session in
            for character in text {
                if character == "\n" {
                    session.lines.append(Sample.prompt((session.lines.last?.id ?? 0) + 1))
                } else if let last = session.lines.indices.last {
                    session.lines[last].spans.append(Span(text: String(character)))
                }
            }
            session.lastOutput = .now
        }
    }

    private func paste(_ text: String) {
        if Rules.lineCount(text) > 1 { pasting = text } else { type(text) }
    }

    private func end() {
        if session.state.isLive { ending = session.id } else { store.end(session.id) }
    }
}

/// Esc, Tab, Ctrl and the four arrows, evenly across the keyboard's bar: seven 44-point keys fit in 320 points.
struct KeyBar: View {
    @Binding var control: Bool

    var body: some View {
        key("esc", "Escape")
        Spacer()
        key("tab", "Tab")
        Spacer()
        Button { control.toggle() } label: {
            Text("ctrl")
                .font(.system(.body, design: .monospaced))
                .foregroundStyle(control ? Color.white : Color.accentColor)
                .padding(.horizontal, 6).padding(.vertical, 2)
                .background(control ? Color.accentColor : Color.clear, in: RoundedRectangle(cornerRadius: 6, style: .continuous))
        }
        .accessibilityLabel("Control")
        .accessibilityAddTraits(control ? .isSelected : [])
        Spacer()
        arrow("arrow.up", "Up Arrow")
        Spacer()
        arrow("arrow.down", "Down Arrow")
        Spacer()
        arrow("arrow.left", "Left Arrow")
        Spacer()
        arrow("arrow.right", "Right Arrow")
    }

    private func key(_ title: String, _ name: String) -> some View {
        Button { control = false } label: { Text(title).font(.system(.body, design: .monospaced)) }
            .accessibilityLabel(name)
    }

    private func arrow(_ symbol: String, _ name: String) -> some View {
        Button { control = false } label: { Image(systemName: symbol) }
            .accessibilityLabel(name)
    }
}

/// Starting, connection away, or ended: one sentence on the bar's colour where the typing happens, with the one next
/// step when there is one (decisions/004). A spinner while the session is waiting on the host.
struct StatusStrip: View {
    let state: SessionState
    let act: () -> Void

    var body: some View {
        HStack(spacing: 12) {
            if state == .starting || state == .away { ProgressView() }
            Text(state.sentence ?? "")
                .font(.subheadline)
                .foregroundStyle(.primary)
                .frame(maxWidth: .infinity, alignment: .leading)
                .fixedSize(horizontal: false, vertical: true)
            if let action = state.action {
                Button(action, action: act).buttonStyle(.bordered)
            }
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
        .frame(maxWidth: .infinity, minHeight: 56)
        .background(Color(uiColor: .solidBar).ignoresSafeArea(edges: .bottom))
        .overlay(alignment: .top) { Divider() }
    }
}

/// The 16 standard colours per appearance (decisions/002): each at least 3:1 against the page's ground, white in light
/// and black in dark (story 003); measured in designs/001-terminal.md.
enum Palette {
    static func color(_ index: ANSIColor) -> Color {
        let (light, dark) = shades[min(max(index, 0), 15)]
        return Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(hex: dark) : UIColor(hex: light) })
    }

    /// (light, dark): black, red, green, yellow, blue, magenta, cyan, white, then the bright eight.
    static let shades: [(UInt32, UInt32)] = [
        (0x000000, 0x8E8E93), (0xC41A16, 0xFF6961), (0x1D7F2F, 0x4CD964), (0x8A6A00, 0xFFD60A),
        (0x0A50D0, 0x6BA4FF), (0xA02FB0, 0xDA8FFF), (0x0B7285, 0x5AC8FA), (0x6E6E73, 0xE5E5EA),
        (0x6E6E73, 0x98989D), (0xD70015, 0xFF7B73), (0x248A3D, 0x30D158), (0x946C00, 0xFFE15A),
        (0x0040DD, 0x8AB8FF), (0x8944AB, 0xE5A9FF), (0x0E7C86, 0x70D7FF), (0x3A3A3C, 0xFFFFFF),
    ]
}

extension UIColor {
    convenience init(hex: UInt32) {
        self.init(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }
}

/// A session's title on one line, cut in the middle when it doesn't fit, so its folder stays (decisions/008).
struct SessionTitle: View {
    let title: String
    var font: Font = .body

    var body: some View {
        Text(title).font(font).lineLimit(1).truncationMode(.middle)
    }
}
