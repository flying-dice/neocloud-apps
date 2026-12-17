import SwiftUI

@main
struct SkillsStudyApp: App {
    let options = LaunchOptions()
    var body: some Scene {
        WindowGroup { Frame(options: options) }
    }
}

extension EnvironmentValues { @Entry var installed = false }

/// -narrow pins a 360×420 window.
struct Frame: View {
    let options: LaunchOptions
    @State private var store: Store
    init(options: LaunchOptions) {
        self.options = options
        let s = Store(fixture: options.fixture)
        s.refusalsRemaining = options.refusals
        _store = State(initialValue: s)
    }
    var body: some View {
        Group {
            if options.narrow {
                RootView(store: store)
                    .frame(width: 360, height: 420)
                    .clipShape(.rect(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(.separator))
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(Color(.systemGroupedBackground))
            } else { RootView(store: store) }
        }
        .environment(\.installed, options.installed)
        .tint(.blue)
    }
}

/// One hierarchy owns drafts, the editor and confirmations, above every layout branch,
/// so crossing 700 or 900 pt (rotation, resize) never rebuilds them.
struct RootView: View {
    @Bindable var store: Store
    @State private var ui = UIState()
    @FocusState private var searchFocus: Bool
    var body: some View {
        GeometryReader { geo in
            let panes = geo.size.width >= 900 ? 3 : geo.size.width >= 700 ? 2 : 1
            Group {
                switch store.state {
                case .loading: ProgressView("Loading skills…").frame(maxWidth: .infinity, maxHeight: .infinity)
                case .failed(let why): FailedView(reason: why) { store.retryLoad() }
                case .loaded:
                    switch panes {
                    case 3: ThreePane(store: store, ui: ui, focus: $searchFocus)
                    case 2: TwoPane(store: store, ui: ui, focus: $searchFocus)
                    default: StackLayout(store: store, ui: ui, focus: $searchFocus)
                    }
                }
            }
            .overlay(alignment: .bottom) { ToastView(store: store) }
            .onChange(of: panes) { _, n in cross(to: n) }
        }
        .modifier(Presentations(store: store, ui: ui))
    }

    /// Search focus is restored by the newly mounted QueryField itself, from the latest intent.
    private func cross(to panes: Int) {
        if panes != 2 { ui.showLibrary = false }
    }
}

struct FailedView: View {
    let reason: String
    let retry: () -> Void
    var body: some View {
        NavigationStack {
            ContentUnavailableView {
                Label("Skills didn\u{2019}t load", systemImage: "exclamationmark.triangle")
            } description: { Text(reason) } actions: {
                Button("Try Again", action: retry).buttonStyle(.glassProminent).controlSize(.large)
                    .accessibilityIdentifier("tryAgain")
            }
            .windowMenu()
        }
    }
}

/// Installed only: one trailing slot in the first navigation row.
struct WindowMenuSlot: ViewModifier {
    @Environment(\.installed) private var installed
    @State private var about = false
    func body(content: Content) -> some View {
        content.toolbar {
            if installed {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Button("About This Study", systemImage: "info.circle") { about = true }
                        Section("Launcher (mock, unavailable)") {
                            Button("Minimise", systemImage: "minus") {}.disabled(true)
                            Button("Close Window", systemImage: "xmark") {}.disabled(true)
                        }
                    } label: { Label("Window", systemImage: "macwindow").frame(minWidth: 44, minHeight: 44) }
                    .accessibilityIdentifier("windowMenu")
                }
            }
        }
        .alert("About This Study", isPresented: $about) { Button("OK") {} } message: {
            Text("A design study with temporary fixture skills. Nothing is sent to a host or agent; saves are simulated and Copy uses this device\u{2019}s clipboard only.")
        }
    }
}
extension View { func windowMenu() -> some View { modifier(WindowMenuSlot()) } }

struct ToastView: View {
    @Bindable var store: Store
    var body: some View {
        if let t = store.toast {
            Text(t).font(.subheadline.weight(.medium)).padding(.horizontal, 16).frame(minHeight: 44)
                .glassEffect(.regular, in: .capsule)
                .padding(.bottom, 72)
                .accessibilityIdentifier("toast")
                .task(id: t) {
                    AccessibilityNotification.Announcement(t).post()
                    try? await Task.sleep(for: .seconds(2.5))
                    if store.toast == t { store.toast = nil }
                }
        }
    }
}
