import SwiftUI

/// Run xcodegen generate in this folder and launch NotebookStudy on iOS 27.
/// Launch arguments: -note, -width <pt>, -height <pt>, -installed, -failed, -empty, -slowTick.
@main
struct NotebooksGlassApp: App {
    @State private var store = Store(args: ProcessInfo.processInfo.arguments)

    var body: some Scene {
        WindowGroup {
            Shell().environment(store).tint(Color.brand)
        }
    }
}

struct Shell: View {
    @Environment(Store.self) private var store
    @Environment(\.scenePhase) private var phase

    private func limit(_ flag: String) -> CGFloat {
        let a = ProcessInfo.processInfo.arguments
        guard let i = a.firstIndex(of: flag), i + 1 < a.count, let w = Double(a[i + 1]) else { return .infinity }
        return CGFloat(w)
    }

    var body: some View {
        RootView()
            .background(Color(.systemBackground))
            .frame(maxWidth: limit("-width"), maxHeight: limit("-height"))
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color(.secondarySystemBackground))
            .accessibilityHidden(phase != .active)
            .overlay { if phase != .active { PrivacyCover() } }
            .background { Shortcuts() }
            .onChange(of: phase) { _, p in if p != .active { store.flushNow() } }
    }
}

/// Conceals the open (possibly private, unsaved) note in the app switcher.
struct PrivacyCover: View {
    var body: some View {
        ZStack {
            Color(.systemBackground).ignoresSafeArea()
            VStack(spacing: 12) {
                Image(systemName: "book.closed.fill").font(.system(size: 44)).foregroundStyle(Color.brand)
                Text("Studio").font(.title2.bold())
                Text("Notes are hidden while Notebooks is in the background.")
                    .font(.subheadline).foregroundStyle(Color.dim).multilineTextAlignment(.center)
            }
            .padding(32)
        }
        .accessibilityIdentifier("privacy.cover")
    }
}

/// Hardware keyboard shortcuts (hold ⌘ on iPad to list them).
struct Shortcuts: View {
    @Environment(Store.self) private var store

    var body: some View {
        let ready = store.load == .loaded
        let note = ready && store.current != nil && store.detailVisible
        Group {
            Button("Try Again") { store.retry() }.keyboardShortcut("r").disabled(store.load != .failed)
            Button("New Note") { store.compose() }.keyboardShortcut("n").disabled(!ready || store.locked)
            Button("Search Notes") { store.requestSearch() }.keyboardShortcut("f", modifiers: [.command, .shift]).disabled(!ready || store.locked)
            Button("Switch Read and Write") { store.toggleMode() }.keyboardShortcut("e").disabled(!note || store.theirs != nil)
            Button("Bookmark") { store.toggleBookmark() }.keyboardShortcut("d").disabled(!note || store.locked)
            Button("Back") { store.back() }.keyboardShortcut("[").disabled(!ready || store.pane == .library || store.locked)
            Button("Save Now") { store.flushNow() }.keyboardShortcut("s").disabled(!note || !store.dirty || store.locked)
        }
        .frame(width: 0, height: 0).opacity(0).accessibilityHidden(true)
    }
}
