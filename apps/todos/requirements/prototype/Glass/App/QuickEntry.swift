import SwiftUI

/// Quick entry. Floating is one `.glassEffect` panel, sized to its contents, with flat controls.
/// Inline (-entry inline) puts the same controls on the solid bar for comparison.
/// The destination stays written above the field while typing (decision 006).
struct QuickEntry: View {
    let destination: Destination
    @Environment(Board.self) private var board
    @Environment(\.entryStyle) private var style
    @Environment(\.saveLatency) private var latency
    @FocusState private var focused: Bool

    var body: some View {
        if let label = board.destinationLabel(destination) {
            switch style {
            case .floating:
                fields(label)
                    .padding(.leading, 16)
                    .padding(.trailing, 4)
                    .padding(.vertical, 6)
                    .glassEffect(.regular, in: .rect(cornerRadius: 24))
                    .padding(.horizontal, 12)
                    .padding(.bottom, 8)
            case .inline:
                VStack(spacing: 0) {
                    Divider()
                    fields(label)
                        .padding(.leading, 16)
                        .padding(.trailing, 4)
                        .padding(.vertical, 4)
                }
                .background(.bar)
            }
        }
    }

    private func fields(_ label: String) -> some View {
        let draft = Binding { board.drafts[destination] ?? "" } set: { board.setDraft(destination, $0) }
        let empty = draft.wrappedValue.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        let busy = board.pending[destination] != nil
        return VStack(alignment: .leading, spacing: 0) {
            // Primary, not secondary grey, so it holds contrast over moving rows.
            Text(label)
                .font(.footnote.weight(.semibold))
                .foregroundStyle(.primary)
                .lineLimit(2)
                .truncationMode(.middle)
                .frame(minHeight: 20)
                // Hidden because the field's accessibility label carries it. Tests read field.label.
                .accessibilityHidden(true)
            HStack(spacing: 4) {
                TextField("Title", text: draft, prompt: Text("Type a new todo").foregroundStyle(.secondary))
                    .focused($focused)
                    .submitLabel(.send)
                    .onSubmit { add(); focused = true }
                    .accessibilityLabel(label)
                    .accessibilityIdentifier("entryField")
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                    .contentShape(.rect)
                    .onTapGesture { focused = true }
                Button(action: add) {
                    Image(systemName: "arrow.up.circle.fill")
                        .font(.title)
                        .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                        .foregroundStyle(empty ? Color(.tertiaryLabel) : Color.accentColor)
                        .frame(width: 44, height: 44)
                        .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .disabled(empty)
                .accessibilityLabel("Add")
                .accessibilityValue(busy ? "Saving" : "")
                .accessibilityIdentifier("entryAdd")
            }
            if let message = board.entryMessage[destination] {
                Text(message)
                    .font(.footnote)
                    .foregroundStyle(.red)
                    .padding(.bottom, 4)
                    .accessibilityIdentifier("entryMessage")
            }
        }
        // Focus loss is not recorded. A rotation rebuilds this view and must restore focus.
        // Navigation clears it instead (PhoneStack, Lists selection).
        .onChange(of: focused) { _, now in if now { board.composerFocus = destination } }
        .onAppear { if board.composerFocus == destination { focused = true } }
        // Opening a todo or focusing its title or notes clears composerFocus. End the
        // keyboard here too, so it really leaves on iPad where the composer stays on screen.
        .onChange(of: board.composerFocus) { _, now in if now != destination { focused = false } }
    }

    private func add() {
        guard let p = board.submit(destination) else {
            if let m = board.entryMessage[destination] { AccessibilityNotification.Announcement(m).post() }
            return
        }
        Task {
            try? await Task.sleep(for: .seconds(latency))
            board.finish(p)
        }
    }
}
