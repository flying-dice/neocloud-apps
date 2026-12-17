import SwiftUI

/// The middle column: a destination's todos, solid content under native chrome,
/// with quick entry floating over the foot (or inline, by launch option).
struct TodosView: View {
    let destination: Destination
    let showsListsButton: Bool
    @Environment(Board.self) private var board

    var body: some View {
        content
            .navigationTitle(board.title(destination))
            .navigationBarTitleDisplayMode(showsListsButton ? .inline : .large)
            .toolbar { toolbar }
            // Story 009: the banner sits above the todos, outside the scroll and any empty state.
            .safeAreaInset(edge: .top, spacing: 0) {
                if let failure = board.failure { RetryBanner(failure: failure) }
            }
            .safeAreaInset(edge: .bottom, spacing: 0) {
                VStack(spacing: 8) {
                    if let offer = board.deleted { UndoBar(offer: offer) }
                    if board.phase == .ready { QuickEntry(destination: destination) }
                }
            }
            // One primary title carries the consequence. The grey alert message measured about 3:1.
            .alert(deletionTitle, isPresented: deletionPresented, presenting: board.pendingListDeletion) { id in
                Button("Cancel", role: .cancel) { board.pendingListDeletion = nil }
                Button("Delete", role: .destructive) {
                    board.pendingListDeletion = nil
                    // A replayed confirmation names an id that no longer exists and does nothing.
                    board.deleteList(id)
                }
            }
    }

    @ViewBuilder private var content: some View {
        switch board.phase {
        case .loading:
            ProgressView("Loading Todos")
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        case .failed:
            ContentUnavailableView {
                Label("Todos Didn’t Load", systemImage: "exclamationmark.triangle")
            } actions: {
                Button { board.loadSample() } label: {
                    Text("Try Again").frame(minWidth: 44, minHeight: 44)
                }
                .buttonStyle(.bordered)
                .accessibilityIdentifier("tryAgain")
            }
        case .ready:
            if board.lists.isEmpty {
                ContentUnavailableView("No Lists", systemImage: "list.bullet",
                                       description: Text("Add a list to keep todos in."))
            } else {
                rows
            }
        }
    }

    private var rows: some View {
        let items = board.visible(destination)
        return List {
            ForEach(items) { todo in
                TodoRow(todo: todo, showsList: isSmart)
            }
        }
        .listStyle(.plain)
        .overlay {
            if items.isEmpty {
                if destination == .smart(.completed) {
                    ContentUnavailableView("Nothing has been completed yet.", systemImage: "checkmark.circle")
                } else {
                    ContentUnavailableView("No Todos", systemImage: "checklist",
                                           description: Text("Type one below."))
                }
            }
        }
    }

    private var listID: Int? {
        if case .list(let id) = destination { return id }
        return nil
    }

    private var isSmart: Bool {
        if case .smart = destination { return true }
        return false
    }

    @ToolbarContentBuilder private var toolbar: some ToolbarContent {
        if showsListsButton {
            ToolbarItem(placement: .topBarLeading) {
                Button("Lists", systemImage: "sidebar.left") { board.listsPresented = true }
                    .accessibilityIdentifier("listsButton")
            }
        }
        if let id = listID, board.lists.count > 1 {
            ToolbarItem(placement: .primaryAction) {
                Menu("More", systemImage: "ellipsis") {
                    Button("Delete List", systemImage: "trash", role: .destructive) {
                        board.pendingListDeletion = id
                    }
                }
                .accessibilityIdentifier("listMenu")
            }
        }
    }

    private var deletionPresented: Binding<Bool> {
        Binding { board.pendingListDeletion.flatMap { board.list($0) } != nil }
            set: { if !$0 { board.pendingListDeletion = nil } }
    }

    private var deletionTitle: String {
        "Delete “\(board.pendingListDeletion.flatMap { board.list($0)?.name } ?? "List")” and all its todos?"
    }
}

struct TodoRow: View {
    let todo: Todo
    let showsList: Bool
    @Environment(Board.self) private var board

    var body: some View {
        let selected = board.selectedTodo == todo.ref
        HStack(spacing: 2) {
            Button {
                // The row's state is passed, so a repeated tap after the change does nothing.
                if board.setDone(todo.ref, from: todo.done) {
                    AccessibilityNotification.Announcement(todo.done ? "Restored \(todo.title)" : "Completed \(todo.title)").post()
                }
            } label: {
                Image(systemName: todo.done ? "checkmark.circle.fill" : "circle")
                    .font(.title2)
                    .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                    .foregroundStyle(Color.accentColor)
                    .frame(width: 44, height: 44)
                    .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(todo.done ? "Restore \(todo.title)" : "Complete \(todo.title)")
            .accessibilityIdentifier("toggle-\(todo.title)")

            Button {
                // Opening a todo ends entry, so a later rotation does not refocus the composer.
                board.composerFocus = nil
                board.selectedTodo = todo.ref
            } label: {
                HStack {
                    VStack(alignment: .leading, spacing: 1) {
                        Text(todo.title)
                            .foregroundStyle(todo.done ? .secondary : .primary)
                        if showsList, let list = board.list(todo.listID) {
                            Text(list.name).font(.subheadline).foregroundStyle(.secondary)
                        }
                        if let due = todo.due { DueLine(date: due, overdue: board.isOverdue(todo)) }
                    }
                    .padding(.vertical, 6)
                    Spacer(minLength: 8)
                    if todo.flagged {
                        Image(systemName: "flag.fill")
                            .foregroundStyle(.orange)
                            .accessibilityHidden(true)
                    }
                }
                .frame(minHeight: 44)
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(rowLabel)
            .accessibilityHint("Shows details")
            .accessibilityAddTraits(selected ? .isSelected : [])
            .accessibilityIdentifier("row-\(todo.title)")
        }
        .listRowInsets(EdgeInsets(top: 0, leading: 6, bottom: 0, trailing: 16))
        .listRowBackground(selected ? Color.accentColor.opacity(0.14) : nil)
    }

    /// Always names the list for VoiceOver, even where the row does not show it.
    private var rowLabel: String {
        var parts = [todo.title]
        if let list = board.list(todo.listID) { parts.append(list.name) }
        if let due = todo.due { parts.append((board.isOverdue(todo) ? "Overdue, " : "Due ") + board.dayText(due)) }
        if todo.flagged { parts.append("Flagged") }
        parts.append(todo.done ? "Done" : "Not done")
        return parts.joined(separator: ", ")
    }
}

/// Overdue is never colour alone. It adds a clock symbol and semibold text.
struct DueLine: View {
    let date: Date
    let overdue: Bool
    @Environment(Board.self) private var board

    var body: some View {
        Label {
            Text(board.dayText(date)).fontWeight(overdue ? .semibold : .regular)
        } icon: {
            Image(systemName: overdue ? "clock.badge.exclamationmark" : "calendar")
        }
        .font(.subheadline)
        .foregroundStyle(overdue ? Color.red : .secondary)
    }
}

struct RetryBanner: View {
    let failure: PendingAdd
    @Environment(Board.self) private var board

    var body: some View {
        HStack {
            // A long title is capped at two lines so Retry stays in reach. VoiceOver reads it whole.
            Label("“\(failure.title)” wasn’t added.", systemImage: "exclamationmark.circle")
                .lineLimit(2)
                .truncationMode(.middle)
                .accessibilityLabel("\(failure.title) wasn’t added.")
            Spacer(minLength: 8)
            Button { board.retry(failure.token) } label: {
                Text("Retry").frame(minWidth: 44, minHeight: 44)
            }
            .fixedSize()
            .accessibilityIdentifier("retry")
        }
        .padding(.horizontal, 16)
        .background(Color(.secondarySystemBackground))
        .onAppear { AccessibilityNotification.Announcement("\(failure.title) wasn’t added. Retry is available.").post() }
    }
}

/// Story 006. For this study the offer stays until dismissed or superseded by another delete.
struct UndoBar: View {
    let offer: DeletedTodo
    @Environment(Board.self) private var board

    var body: some View {
        HStack(spacing: 4) {
            Text("Deleted “\(offer.todo.title)”").lineLimit(2)
            Spacer()
            Button {
                if board.undo(offer) != nil {
                    AccessibilityNotification.Announcement("Restored \(offer.todo.title)").post()
                }
            } label: {
                Text("Undo Delete").frame(minWidth: 44, minHeight: 44)
            }
            .keyboardShortcut("z", modifiers: .command)
            .accessibilityIdentifier("undo")
            Button { board.dismissUndo(offer) } label: {
                Image(systemName: "xmark").frame(width: 44, height: 44)
            }
            .accessibilityLabel("Dismiss")
            .accessibilityIdentifier("dismissUndo")
        }
        .padding(.leading, 16)
        .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 14))
        .padding(.horizontal, 12)
        .onAppear { AccessibilityNotification.Announcement("Deleted \(offer.todo.title). Undo is available.").post() }
    }
}
