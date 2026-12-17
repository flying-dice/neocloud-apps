import SwiftUI

@main
struct ProcessesStudyApp: App {
    @State private var store = Store(args: ProcessInfo.processInfo.arguments)
    private let args = Set(ProcessInfo.processInfo.arguments)

    var body: some Scene {
        WindowGroup {
            Shell(frame: args.contains("-small") ? CGSize(width: 320, height: 568)
                    : args.contains("-narrow") ? CGSize(width: 360, height: 420) : nil,
                  installed: args.contains("-installed"))
                .environment(store)
                .tint(.blue)
                .task { store.schedule() }
        }
    }
}

struct Shell: View {
    let frame: CGSize?
    let installed: Bool

    var body: some View {
        Group {
            if let frame {
                ZStack {
                    Color(.systemGray5).ignoresSafeArea()
                    RootView()
                        .frame(width: frame.width, height: frame.height)
                        .clipShape(RoundedRectangle(cornerRadius: 20))
                        .overlay(RoundedRectangle(cornerRadius: 20).stroke(Color(.separator)))
                        .accessibilityIdentifier("narrow.frame")
                }
            } else {
                RootView()
            }
        }
        .overlay(alignment: .top) { if installed { WindowMenu() } }
    }
}

/// Discreet mock of the launcher's window menu, for framing checks only.
struct WindowMenu: View {
    var body: some View {
        Menu {
            Button("About Processes") {}
            Button("Close Window (mock)") {}
        } label: {
            Image(systemName: "ellipsis")
                .font(.footnote.weight(.bold))
                .foregroundStyle(.secondary)
                .frame(width: 44, height: 22)
                .background(.thinMaterial, in: Capsule())
                .frame(width: 60, height: 44)
                .contentShape(Rectangle())
        }
        .accessibilityLabel("Window Menu")
        .accessibilityIdentifier("installed.menu")
    }
}
