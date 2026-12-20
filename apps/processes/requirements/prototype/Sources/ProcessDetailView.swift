// The open program, as iOS 18 Contacts' card (proven on the 18.6 simulator): who it is at the top, its facts in grouped
// rows (Settings' read-only values), and the actions last, each in its own group, the destructive one red, with what
// each does written under it (decision 007).
import SwiftUI

struct ProcessDetailView: View {
    @Environment(Store.self) private var store
    @Environment(\.wide) private var wide
    @Environment(\.expansion) private var expansion
    let proc: Proc

    var body: some View {
        let parent = store.proc(pid: proc.ppid)
        let children = Rules.children(of: proc, in: store.processes)
        ScrollViewReader { scroller in
        List {
            // Who it is: the full name, which wraps (the bar's title would cut a long one), over its PID and state.
            Section {
                VStack(alignment: .leading, spacing: 4) {
                    Text(proc.name).font(.title3.weight(.semibold)).fixedSize(horizontal: false, vertical: true)
                    Text(proc.hasQuit ? "PID \(String(proc.pid)) · Has Quit" : "PID \(String(proc.pid)) · \(proc.state.title)")
                        .font(.subheadline).foregroundStyle(.secondary)
                }
                .padding(.vertical, 4)
                .accessibilityElement(children: .combine)
            }
            Section {
                LabeledContent("CPU", value: proc.cpu.map(Rules.percent) ?? "No CPU yet")
                LabeledContent("Memory", value: Rules.bytes(proc.memory))
                LabeledContent("Virtual Memory", value: Rules.bytes(proc.virtualMemory))
                LabeledContent("Threads", value: "\(proc.threads)")
            }
            Section {
                LabeledContent("User", value: proc.user)
                LabeledContent("Running Time", value: Rules.duration(proc.elapsed))
            }
            Section("Command") {
                CopyableText(text: proc.command ?? "Not reported", monospaced: proc.command != nil)
            }
            Section("Executable") {
                CopyableText(text: proc.executable ?? "Not reported", monospaced: proc.executable != nil)
            }
            // Where it came from and what it started (story 006). Following one opens it in this one's place.
            Section("Parent") {
                if let parent {
                    FollowRow(proc: parent)
                } else {
                    Text(proc.ppid == nil ? "None" : "Not running").foregroundStyle(.secondary)
                }
            }
            if !children.isEmpty {
                Section("Children") {
                    ForEach(children) { FollowRow(proc: $0) }
                }
            }
            EndingSections(proc: proc)
        }
        .listStyle(.insetGrouped)
        // Launch states that are about ending (-confirm, -asked…) start with the endings at the top, as the web's spec
        // steps scroll them there.
        .onAppear { if store.revealEndings { DispatchQueue.main.async { scroller.scrollTo("endings", anchor: .top) } } }
        }
        .navigationTitle(proc.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if wide { ExpandButton(expansion: expansion) }
        }
    }
}

/// Terminate and Force Terminate, each in its own group with what it does under it, as iPhone Storage's Offload App
/// and Delete App (stories 007 and 008). When neither can be used, both stay, dimmed, with why under them (story 010).
struct EndingSections: View {
    @Environment(Store.self) private var store
    let proc: Proc

    var body: some View {
        let endings = store.machine.endings
        let result = store.results[proc.id]
        Group { content(endings, result) }
    }

    @ViewBuilder private func content(_ endings: [Ending], _ result: String?) -> some View {
        if let refusal = store.refusal(proc) {
            Section {
                ForEach(endings, id: \.self) { EndingButton(proc: proc, ending: $0).disabled(true) }
            } footer: {
                Text([result, refusal.reason].compactMap { $0 }.joined(separator: " "))
            }
            .id("endings")
        } else {
            if endings.contains(.terminate) {
                Section {
                    EndingButton(proc: proc, ending: .terminate)
                } footer: {
                    Text(result.map { "\($0) If it keeps running, it ignored the request." } ?? Rules.explanation(.terminate, proc))
                }
                .id("endings")
            }
            if endings.contains(.force) {
                Section {
                    EndingButton(proc: proc, ending: .force)
                } footer: {
                    Text(endings.contains(.terminate) ? Rules.explanation(.force, proc)
                         : "This machine can only stop a program at once. " + Rules.explanation(.force, proc))
                }
                .id(endings.contains(.terminate) ? "force" : "endings")
            }
        }
    }
}

/// One way to end the program, and its question: an action sheet on iPhone, a popover from the button on iPad, as
/// iPhone Storage asks before Delete App. Cancel (or Escape) sends nothing.
struct EndingButton: View {
    @Environment(Store.self) private var store
    let proc: Proc
    let ending: Ending

    var body: some View {
        let question = Rules.question(ending, proc)
        Button(ending.title, role: ending == .force ? .destructive : nil) { store.confirming = ending }
            .confirmationDialog(question.title, isPresented: Binding(get: { store.confirming == ending },
                                                                     set: { if !$0 { store.confirming = nil } }),
                                titleVisibility: .visible) {
                Button(ending.title, role: ending == .force ? .destructive : nil) { store.end(proc, ending) }
            } message: {
                Text(question.message)
            }
    }
}

/// A program the person can follow to: its name and PID, opening it in place.
struct FollowRow: View {
    @Environment(Store.self) private var store
    let proc: Proc

    var body: some View {
        Button { store.selection = proc.id } label: {
            HStack {
                Text(proc.name).foregroundStyle(.primary).lineLimit(1)
                Spacer(minLength: 8)
                Text("PID \(String(proc.pid))").foregroundStyle(.secondary).monospacedDigit()
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    .accessibilityHidden(true)
            }
        }
        // Opens a page, as Settings' rows: the name in the text colour, not the tint.
        .tint(.primary)
        .accessibilityHint("Opens this program")
    }
}

/// A long value the person may want elsewhere: wraps, can be selected, and copies from its menu (story 005).
struct CopyableText: View {
    let text: String
    var monospaced = true

    var body: some View {
        Text(text)
            .font(monospaced ? .callout.monospaced() : .body)
            .foregroundStyle(monospaced ? .primary : .secondary)
            .fixedSize(horizontal: false, vertical: true)
            .textSelection(.enabled)
            .contextMenu {
                Button { UIPasteboard.general.string = text } label: { Label("Copy", systemImage: "document.on.document") }
            }
    }
}
