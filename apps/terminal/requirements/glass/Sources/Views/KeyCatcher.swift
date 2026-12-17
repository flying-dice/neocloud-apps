import SwiftUI
import UIKit

/// A real first responder: software keyboard text, hardware keys and Command shortcuts reach the shell through it.
final class KeyCatcher: UIView, UIKeyInput {
    struct Commands {
        var session: () -> Void = {}
        var copy: () -> Void = {}
        var paste: () -> Void = {}
        var newSession: () -> Void = {}
    }

    var onKey: (Key) -> Void = { _ in }
    var commands = Commands()
    var wantsFocus = true

    // Plain ASCII, no autocorrect, no smart punctuation: what is typed is what the shell gets.
    var keyboardType: UIKeyboardType = .asciiCapable
    var autocorrectionType: UITextAutocorrectionType = .no
    var autocapitalizationType: UITextAutocapitalizationType = .none
    var spellCheckingType: UITextSpellCheckingType = .no
    var smartQuotesType: UITextSmartQuotesType = .no
    var smartDashesType: UITextSmartDashesType = .no
    var smartInsertDeleteType: UITextSmartInsertDeleteType = .no
    var keyboardAppearance: UIKeyboardAppearance = .default
    var returnKeyType: UIReturnKeyType = .default

    override init(frame: CGRect) {
        super.init(frame: frame)
        isAccessibilityElement = true
        accessibilityIdentifier = "terminal.input"
        accessibilityLabel = "Terminal input"
        accessibilityTraits = .allowsDirectInteraction
        refreshValue()
        inputAssistantItem.leadingBarButtonGroups = []
        inputAssistantItem.trailingBarButtonGroups = []
    }
    required init?(coder: NSCoder) { fatalError() }

    override var canBecomeFirstResponder: Bool { true }
    var hasText: Bool { true }

    func insertText(_ text: String) {
        for part in text.split(separator: "\n", omittingEmptySubsequences: false).enumerated() {
            if part.offset > 0 { onKey(.enter) }
            if !part.element.isEmpty { onKey(.text(String(part.element))) }
        }
    }
    func deleteBackward() { onKey(.backspace) }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        if window != nil, wantsFocus { DispatchQueue.main.async { self.focus() } }
    }

    func focus() {
        guard window != nil, wantsFocus else { return }
        if !isFirstResponder { _ = becomeFirstResponder() }
        refreshValue()
    }

    override func becomeFirstResponder() -> Bool { let r = super.becomeFirstResponder(); refreshValue(); return r }
    override func resignFirstResponder() -> Bool { let r = super.resignFirstResponder(); refreshValue(); return r }
    private func refreshValue() { accessibilityValue = isFirstResponder ? "focused" : "unfocused" }

    // MARK: Hardware keyboard

    override var keyCommands: [UIKeyCommand]? {
        var list: [UIKeyCommand] = [
            cmd(UIKeyCommand.inputUpArrow, [], #selector(arrow(_:))),
            cmd(UIKeyCommand.inputDownArrow, [], #selector(arrow(_:))),
            cmd(UIKeyCommand.inputLeftArrow, [], #selector(arrow(_:))),
            cmd(UIKeyCommand.inputRightArrow, [], #selector(arrow(_:))),
            cmd(UIKeyCommand.inputEscape, [], #selector(escape)),
            cmd("\t", [], #selector(tab)),
            cmd("i", .command, #selector(sessionCmd), "Session"),
            cmd("c", .command, #selector(copyCmd), "Copy"),
            cmd("v", .command, #selector(pasteCmd), "Paste"),
            cmd("n", .command, #selector(newCmd), "New Session"),
        ]
        for c in "abcdefghijklmnopqrstuvwxyz" { list.append(cmd(String(c), .control, #selector(control(_:)))) }
        return list
    }

    private func cmd(_ input: String, _ flags: UIKeyModifierFlags, _ action: Selector, _ title: String? = nil) -> UIKeyCommand {
        let c = UIKeyCommand(input: input, modifierFlags: flags, action: action)
        c.wantsPriorityOverSystemBehavior = true
        if let title { c.discoverabilityTitle = title }
        return c
    }

    @objc private func arrow(_ c: UIKeyCommand) {
        switch c.input {
        case UIKeyCommand.inputUpArrow: onKey(.up)
        case UIKeyCommand.inputDownArrow: onKey(.down)
        case UIKeyCommand.inputLeftArrow: onKey(.left)
        default: onKey(.right)
        }
    }
    @objc private func escape() { onKey(.esc) }
    @objc private func tab() { onKey(.tab) }
    @objc private func control(_ c: UIKeyCommand) { if let ch = c.input?.first { onKey(.ctrl(ch)) } }
    @objc private func sessionCmd() { commands.session() }
    @objc private func copyCmd() { commands.copy() }
    @objc private func pasteCmd() { commands.paste() }
    @objc private func newCmd() { commands.newSession() }
}

struct KeyInput: UIViewRepresentable {
    let model: TerminalModel
    /// The responder holds focus only while a shell is live, so no keyboard shows over an ended or failed session.
    let live: Bool
    let focusTick: Int
    let commands: KeyCatcher.Commands

    final class Coordinator { var tick = -1 }
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> KeyCatcher {
        let v = KeyCatcher()
        v.backgroundColor = .clear
        return v
    }

    func updateUIView(_ v: KeyCatcher, context: Context) {
        let m = model
        let shown = model.token
        // Keys are bound to the session this view was showing when they arrive.
        v.onKey = { m.press($0, expecting: shown) }
        v.commands = commands
        v.wantsFocus = live
        // Queued focus changes re-check the latest request when they run, so a stale one does nothing.
        let coordinator = context.coordinator
        if !live {
            if v.isFirstResponder { DispatchQueue.main.async { if !v.wantsFocus { _ = v.resignFirstResponder() } } }
        } else if coordinator.tick != focusTick {
            coordinator.tick = focusTick
            let tick = focusTick
            DispatchQueue.main.async { if v.wantsFocus, coordinator.tick == tick { v.focus() } }
        }
    }
}
