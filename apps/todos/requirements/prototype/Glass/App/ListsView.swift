import SwiftUI

/// The Lists column: five counted smart lists as tiles, then My Lists, and the
/// labelled New List footer in every layout (story 007).
struct ListsView: View {
    var docked: Bool
    var dismissible = false
    @Environment(Board.self) private var board
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        let columns = Array(repeating: GridItem(.flexible(), spacing: 8), count: typeSize.isAccessibilitySize ? 1 : 2)
        List {
            Section {
                LazyVGrid(columns: columns, spacing: 8) {
                    ForEach(SmartList.allCases) { smart in
                        SmartTile(smart: smart, selected: docked && board.selection == .smart(smart)) {
                            open(.smart(smart))
                        }
                    }
                }
                .listRowInsets(EdgeInsets())
                .listRowBackground(Color.clear)
            }
            if !board.lists.isEmpty {
                Section("My Lists") {
                    ForEach(board.lists) { list in
                        let count = board.count(.list(list.id))
                        Button { open(.list(list.id)) } label: {
                            HStack(spacing: 10) {
                                Image(systemName: "list.bullet")
                                    .foregroundStyle(list.colour.color)
                                    .accessibilityHidden(true)
                                Text(list.name)
                                Spacer()
                                Text("\(count)").monospacedDigit()
                            }
                            .foregroundStyle(.primary)
                            .frame(minHeight: 44)
                            .contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .listRowBackground(docked && board.selection == .list(list.id)
                                           ? Color.accentColor.opacity(0.16) : nil)
                        .accessibilityLabel("\(list.name), \(count) todos")
                        .accessibilityAddTraits(docked && board.selection == .list(list.id) ? .isSelected : [])
                        .accessibilityIdentifier("list-\(list.name)")
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .environment(\.defaultMinListRowHeight, 44)
        .navigationTitle("Lists")
        .navigationBarTitleDisplayMode(docked || dismissible ? .inline : .large)
        .toolbar {
            if dismissible {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") { dismiss() }
                }
            }
        }
        // While this is the 700–899pt Lists sheet it presents New List itself.
        .sheet(isPresented: Binding { dismissible && board.newListPresented }
               set: { board.newListPresented = $0 }) { NewListSheet() }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: 0) {
                Divider()
                Button { board.newListPresented = true } label: {
                    Label("New List", systemImage: "plus.circle")
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .contentShape(.rect)
                }
                .padding(.horizontal, 16)
                .accessibilityIdentifier("newList")
            }
            .background(.bar)
        }
    }

    private func open(_ d: Destination) {
        board.composerFocus = nil
        board.selection = d
        board.selectedTodo = nil
        if dismissible { dismiss() }
    }
}

struct SmartTile: View {
    let smart: SmartList
    let selected: Bool
    let action: () -> Void
    @Environment(Board.self) private var board

    var body: some View {
        let count = board.count(.smart(smart))
        Button(action: action) {
            VStack(alignment: .leading, spacing: 4) {
                HStack {
                    Image(systemName: smart.symbol)
                        .foregroundStyle(smart.color)
                        .accessibilityHidden(true)
                    Spacer()
                    Text("\(count)").font(.headline).monospacedDigit()
                }
                Text(smart.title).font(.subheadline.weight(.semibold))
            }
            .foregroundStyle(.primary)
            .padding(.horizontal, 10)
            .padding(.vertical, 8)
            .frame(maxWidth: .infinity, minHeight: 52, alignment: .leading)
            .background(selected ? Color.accentColor.opacity(0.18) : Color(.secondarySystemGroupedBackground),
                        in: .rect(cornerRadius: 12))
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(smart.title), \(count) todos")
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityIdentifier("smart-\(smart.rawValue)")
    }
}

/// Story 007: a Name and a colour. The colour offered is the next in turn; any can be chosen.
struct NewListSheet: View {
    @Environment(Board.self) private var board
    @Environment(\.dismiss) private var dismiss
    @State private var colour: ListColour?
    @State private var error: ListNameError?
    @FocusState private var focused: Bool

    var body: some View {
        @Bindable var board = board
        let chosen = colour ?? board.nextColour
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: $board.newListName)
                        .focused($focused)
                        .submitLabel(.done)
                        .onSubmit(add)
                        .onChange(of: board.newListName) { error = nil }
                        .frame(minHeight: 44)
                        .accessibilityIdentifier("listName")
                } footer: {
                    if let error { Text(message(error)).foregroundStyle(.red) }
                }
                Section("Colour") {
                    Picker("Colour", selection: Binding { chosen } set: { colour = $0 }) {
                        ForEach(ListColour.allCases, id: \.self) { c in
                            Label { Text(c.name) } icon: { Image(systemName: "circle.fill").foregroundStyle(c.color) }
                                .tag(c)
                        }
                    }
                    .pickerStyle(.navigationLink)
                    .accessibilityIdentifier("listColour")
                }
            }
            .navigationTitle("New List")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { board.newListName = ""; dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add", action: add)
                        .disabled(board.newListName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                        .accessibilityIdentifier("addList")
                }
            }
            .onAppear { focused = true }
        }
        .presentationDetents([.medium, .large])
    }

    private func add() {
        switch board.addList(board.newListName, colour: colour ?? board.nextColour) {
        case .success(let list):
            board.newListName = ""
            board.newListPresented = false
            board.listsPresented = false
            board.selection = .list(list.id)
        case .failure(let e):
            error = e
            AccessibilityNotification.Announcement(message(e)).post()
        }
    }

    private func message(_ e: ListNameError) -> String {
        switch e {
        case .empty: "Enter a name."
        case .tooLong: "A list name can have up to 60 characters."
        case .duplicate: "There is already a list with this name."
        }
    }
}
