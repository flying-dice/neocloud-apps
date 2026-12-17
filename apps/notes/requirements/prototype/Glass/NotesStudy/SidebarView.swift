import SwiftUI

struct SidebarView: View {
    @Bindable var store: Store
    @Environment(\.compactStack) private var compact
    @Environment(\.hostsWindowMenu) private var hostsWindowMenu

    var body: some View {
        List {
            Section("Library") {
                row(.all, "All Notes", "tray", id: "folder.all")
                row(.deleted, "Recently Deleted", "trash", id: "folder.deleted")
            }
            Section("My Folders") {
                ForEach(store.folders) { f in
                    row(.folder(f.id), f.name, "folder", id: "folderRow.\(f.name)")
                        .contextMenu {
                            if f.id != store.firstFolder.id {
                                Button("Delete Folder", systemImage: "trash", role: .destructive) {
                                    store.pendingFolderDelete = f.id
                                }
                            }
                        }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Folders")
        .navigationBarTitleDisplayMode(compact ? .large : .inline)
        .toolbar {
            if hostsWindowMenu { ToolbarItem(placement: .topBarLeading) { WindowMenu(store: store) } }
            if compact {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("New Folder", systemImage: "folder.badge.plus") { store.showNewFolder = true }
                        .accessibilityIdentifier("folder.new")
                }
            }
        }
        .safeAreaInset(edge: .bottom) {
            if !compact { newFolderGlass }
        }
        .folderDeleteConfirmation(store: store)
    }

    private var newFolderGlass: some View {
            GlassEffectContainer {
                Button { store.showNewFolder = true } label: {
                    Image(systemName: "folder.badge.plus")
                        .font(.title3)
                        .frame(width: 48, height: 48).contentShape(.rect)
                }
                .buttonStyle(.plain)
                .foregroundStyle(.tint)
                .glassEffect(.regular.interactive(), in: .circle)
                .accessibilityLabel("New Folder")
                .accessibilityIdentifier("folder.new")
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 20).padding(.bottom, 8)
    }

    private func row(_ p: Place, _ title: String, _ icon: String, id: String) -> some View {
        let on = store.place == p
        return Button { store.choose(p) } label: {
            HStack {
                Label { Text(title).lineLimit(1).truncationMode(.tail) } icon: {
                    Image(systemName: icon).foregroundStyle(.tint)
                }
                Spacer(minLength: 8)
                Text("\(store.count(p))").foregroundStyle(Color.rowSecondary).monospacedDigit()
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .frame(minHeight: 44)
        .listRowBackground(on && !compact ? Color.warmSelection : nil)
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier(id)
    }
}

extension Color {
    /// Warm selected row carried from the approved reference.
    static let warmSelection = Color(light: .init(red: 0.95, green: 0.89, blue: 0.79),
                                     dark: .init(red: 0.33, green: 0.27, blue: 0.18))
    init(light: Color, dark: Color) {
        self.init(UIColor { $0.userInterfaceStyle == .dark ? UIColor(dark) : UIColor(light) })
    }
}

extension View {
    func folderDeleteConfirmation(store: Store) -> some View {
        let target = store.pendingFolderDelete.flatMap { store.folder($0) }
        return confirmationDialog(
            "Delete “\(target?.name ?? "")”?",
            isPresented: Binding(get: { target != nil }, set: { if !$0 { store.pendingFolderDelete = nil } }),
            titleVisibility: .visible,
            presenting: target
        ) { f in
            Button("Delete Folder", role: .destructive) { store.deleteFolder(f.id) }
                .accessibilityIdentifier("folder.delete.confirm")
            Button("Cancel", role: .cancel) { store.pendingFolderDelete = nil }
        } message: { f in
            let n = store.notesWithText(in: f.id)
            Text("\(n == 1 ? "1 note goes" : "\(n) notes go") to Recently Deleted.")
        }
    }
}
