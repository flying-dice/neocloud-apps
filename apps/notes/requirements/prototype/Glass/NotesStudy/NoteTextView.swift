import SwiftUI
import UIKit

private final class WritingView: UITextView {
    var undoTyping: (() -> Void)?
    override var keyCommands: [UIKeyCommand]? {
        let undo = UIKeyCommand(input: "z", modifierFlags: .command, action: #selector(reverseEdit))
        undo.wantsPriorityOverSystemBehavior = true
        return [undo] + (super.keyCommands ?? [])
    }
    @objc private func reverseEdit() { undoTyping?() }
}

/// UITextView wrapper. Plain text data with a prominent first line drawn
/// by attributes only. Selection and focus live in the store per note so
/// they survive rotation, layout changes and hidden remounts.
struct NoteTextView: UIViewRepresentable {
    let store: Store
    let noteID: UUID
    let editable: Bool
    let focusToken: Int

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> UITextView {
        let v = WritingView()
        v.undoTyping = { [weak coordinator = context.coordinator, weak v] in
            if let v { coordinator?.undo(v) }
        }
        if editable { store.undoTyping = v.undoTyping }
        v.adjustsFontForContentSizeCategory = true
        v.backgroundColor = .systemBackground
        v.textContainerInset = UIEdgeInsets(top: 12, left: 20, bottom: 96, right: 20)
        v.keyboardDismissMode = .interactive
        let selection = store.selections[noteID]
        if v.isEditable != editable { v.isEditable = editable }
        v.typingAttributes = Self.body
        Self.style(v, text: store.text(for: noteID))
        if let r = selection { v.selectedRange = Self.clamp(r, v.text) }
        v.delegate = context.coordinator
        context.coordinator.lastFocus = focusToken
        context.coordinator.focusIfRequested(v)
        return v
    }

    func updateUIView(_ v: UITextView, context: Context) {
        context.coordinator.parent = self
        let t = store.text(for: noteID)
        if v.text != t {
            let r = v.selectedRange
            context.coordinator.resetUndo()
            Self.style(v, text: t)
            v.selectedRange = Self.clamp(r, t)
        }
        if v.isEditable != editable { v.isEditable = editable }
        if focusToken != context.coordinator.lastFocus {
            context.coordinator.lastFocus = focusToken
            context.coordinator.focusIfRequested(v)
        }
    }

    static func dismantleUIView(_ v: UITextView, coordinator: Coordinator) {
        coordinator.parent.store.selections[coordinator.parent.noteID] = v.selectedRange
    }

    static var body: [NSAttributedString.Key: Any] {
        [.font: UIFont.preferredFont(forTextStyle: .body), .foregroundColor: UIColor.label]
    }

    static func style(_ v: UITextView, text: String) {
        let s = v.textStorage
        s.beginEditing()
        if s.string != text { s.replaceCharacters(in: NSRange(location: 0, length: s.length), with: text) }
        s.addAttributes(body, range: NSRange(location: 0, length: s.length))
        if let first = Note.titleRange(text) {
            let title = UIFont.preferredFont(forTextStyle: .title1)
            s.addAttribute(.font, value: UIFont(descriptor: title.fontDescriptor.withSymbolicTraits(.traitBold) ?? title.fontDescriptor, size: 0), range: first)
        }
        s.endEditing()
    }

    static func clamp(_ r: NSRange, _ s: String) -> NSRange {
        let len = (s as NSString).length
        let loc = min(r.location, len)
        return NSRange(location: loc, length: min(r.length, len - loc))
    }

    final class Coordinator: NSObject, UITextViewDelegate {
        var parent: NoteTextView
        var lastFocus = 0
        private var previousSelection = NSRange(location: 0, length: 0)
        private var history: [(String, NSRange)] = []

        func resetUndo() { history.removeAll() }

        func undo(_ view: UITextView) {
            guard view.window != nil, parent.store.selected == parent.noteID,
                  let (before, selection) = history.popLast() else { return }
            NoteTextView.style(view, text: before)
            view.selectedRange = selection
            parent.store.edit(parent.noteID, before)
        }
        init(_ p: NoteTextView) { parent = p }

        /// Consumes a compose or launch request, or restores focus this note had.
        func focusIfRequested(_ v: UITextView) {
            let s = parent.store, id = parent.noteID
            guard parent.editable, s.pendingFocusNote == id || s.focusedNote == id else { return }
            s.pendingFocusNote = nil
            DispatchQueue.main.async { [weak v] in
                guard let v, v.window != nil, s.selected == id else { return }
                v.becomeFirstResponder()
            }
        }

        func textViewDidChange(_ v: UITextView) {
            if v.markedTextRange == nil {
                let before = parent.store.text(for: parent.noteID)
                if before != v.text {
                    history.append((before, NoteTextView.clamp(previousSelection, before)))
                    if history.count > 30 { history.removeFirst() }
                }
                NoteTextView.style(v, text: v.text)
            }
            parent.store.edit(parent.noteID, v.text)
        }
        func textViewDidChangeSelection(_ v: UITextView) { parent.store.selections[parent.noteID] = v.selectedRange }
        func textViewDidBeginEditing(_ v: UITextView) {
            parent.store.focusedNote = parent.noteID
        }
        func textViewDidEndEditing(_ v: UITextView) {
            // A remount ends editing too. Only a live, on-screen view clears focus.
            if parent.store.focusedNote == parent.noteID {
                if v.window != nil, parent.store.focusedNote == parent.noteID { parent.store.focusedNote = nil }
            }
        }
        func textView(_ v: UITextView, shouldChangeTextIn range: NSRange, replacementText text: String) -> Bool {
            previousSelection = v.selectedRange
            guard let r = Range(range, in: v.text) else { return false }
            if v.text.replacingCharacters(in: r, with: text).count <= Note.limit { return true }
            let part = Note.fitting(text, in: v.text, replacing: r)
            guard !part.isEmpty,
                  let start = v.position(from: v.beginningOfDocument, offset: range.location),
                  let end = v.position(from: start, offset: range.length),
                  let selection = v.textRange(from: start, to: end) else { return false }
            v.replace(selection, withText: part)
            return false
        }
    }
}
