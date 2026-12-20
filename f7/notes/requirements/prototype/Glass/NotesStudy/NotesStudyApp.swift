import SwiftUI

@main
struct NotesStudyApp: App {
    @State private var store: Store = {
        let s = Store()
        Fixture().apply(to: s)
        return s
    }()

    var body: some Scene {
        WindowGroup {
            WindowFrame(store: store)
                .tint(.blue)
        }
        .commands {
            CommandMenu("Simulate") { SimulationItems(store: store) }
        }
    }
}

/// Labelled prototype-only controls. Not part of the proposed product.
struct SimulationItems: View {
    @Bindable var store: Store
    var body: some View {
        if store.selected != nil {
            Button("Undo Typing") { store.undoTyping?() }
        }
        Toggle("Fail Next Save", isOn: $store.failNextSave)
            .accessibilityIdentifier("sim.failNextSave")
        Toggle("Slow Saves", isOn: $store.slowSaves)
            .accessibilityIdentifier("sim.slowSaves")
        Button("Agent Adds to Open Note") { store.externalAppend() }
            .accessibilityIdentifier("sim.append")
        Button("Agent Creates a Note") { store.externalCreate() }
            .accessibilityIdentifier("sim.create")
    }
}
