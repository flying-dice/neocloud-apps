import SwiftUI

@main
struct ServicesStudyApp: App {
    @StateObject private var store = Store()
    var body: some Scene {
        WindowGroup {
            WindowFrame { RootView() }
                .environmentObject(store)
        }
    }
}

/// -width/-height draw a smaller, outlined window to check the minimum supported size.
struct WindowFrame<Content: View>: View {
    @ViewBuilder var content: Content
    let flags = Flags.current
    var body: some View {
        content
            .frame(maxWidth: flags.width ?? .infinity, maxHeight: flags.height ?? .infinity)
            .overlay {
                if flags.width != nil { Rectangle().stroke(Color(.separator)).allowsHitTesting(false) }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color(.systemGray4))
    }
}

/// -installed: the launcher's window menu, in the trailing slot of the first navigation bar.
struct WindowMenu: ToolbarContent {
    @State private var about = false
    var body: some ToolbarContent {
        if Flags.current.installed {
            ToolbarItem(placement: .topBarTrailing) {
                Menu {
                    Button("About Services", systemImage: "info.circle") { about = true }
                } label: {
                    Image(systemName: "ellipsis").frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
                }
                .accessibilityLabel("Window menu")
                .accessibilityIdentifier("window.menu")
                .alert("Services", isPresented: $about) {
                    Button("OK", role: .cancel) {}
                } message: {
                    Text("Read-only inspection of the services this deployment’s operator approved. Readings come from the attached service manager.")
                }
            }
        }
    }
}
