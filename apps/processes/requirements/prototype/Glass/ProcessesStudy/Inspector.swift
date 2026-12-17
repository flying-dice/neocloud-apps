import SwiftUI

struct InspectorPane: View {
    let id: Identity?
    @Environment(Store.self) private var store

    var body: some View {
        Group {
            if let id, let p = store.proc(id) {
                detail(p)
            } else if let id, store.report?.identity == id || store.noticeID == id {
                gone(id)
            } else {
                ContentUnavailableView {
                    Label("No Process Selected", systemImage: "sidebar.right").accessibilityIdentifier("inspector.empty")
                } description: {
                    Text("Choose a process to see its identity and usage.")
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Process")
        .navigationBarTitleDisplayMode(.inline)
        .alert(store.pending.map { "\($0.op.verb)?" } ?? "",
               isPresented: Binding(get: { store.pending != nil }, set: { if !$0 { store.dismiss() } }),
               presenting: store.pending) { pend in
            // Decision 003: Return confirms Terminate; Cancel holds Return for Force Terminate.
            if pend.op == .force {
                Button("Cancel", role: .cancel) { store.dismiss() }
                    .keyboardShortcut(.defaultAction)
                    .accessibilityIdentifier("confirm.cancel")
                Button(pend.op.verb, role: .destructive) { store.confirm(pend.token) }
                    .accessibilityIdentifier("confirm.force")
            } else {
                Button("Cancel", role: .cancel) { store.dismiss() }
                    .accessibilityIdentifier("confirm.cancel")
                Button(pend.op.verb) { store.confirm(pend.token) }
                    .keyboardShortcut(.defaultAction)
                    .accessibilityIdentifier("confirm.terminate")
            }
        } message: { pend in
            Text(pend.op.message(pend))
        }
    }

    private func gone(_ id: Identity) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Label("No Longer in the Reading", systemImage: "questionmark.square.dashed")
                    .font(.title3.bold())
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityIdentifier("inspector.gone")
                Text("PID \(String(id.pid)), started at tick \(String(id.start))").foregroundStyle(.primary.opacity(0.74))
                Notices(id: id)
                if let other = store.procs.first(where: { $0.pid == id.pid && $0.identity != id }) {
                    Button { store.open(other.identity) } label: {
                        Text("Show the New Process with PID \(String(other.pid))").frame(minHeight: 44).contentShape(Rectangle())
                        }
                        .buttonStyle(.bordered)
                        .accessibilityIdentifier("inspector.showNew")
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding()
        }
    }

    private func detail(_ p: Proc) -> some View {
        let reason = store.block(p)
        let off = reason != nil || store.pending != nil
        return ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HStack(alignment: .top, spacing: 12) {
                    Tile(symbol: p.symbol, size: 48)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(p.name)
                            .font(.title2.bold())
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityAddTraits(.isHeader)
                            .accessibilityIdentifier("inspector.title")
                        Text("PID \(String(p.pid)) · UID \(String(p.uid))").foregroundStyle(.primary.opacity(0.74))
                        StatePill(state: p.state)
                    }
                }
                VStack(alignment: .leading, spacing: 8) {
                    ViewThatFits(in: .horizontal) {
                        HStack { terminate(p, off); force(p, off) }
                        VStack(alignment: .leading) { terminate(p, off); force(p, off) }
                    }
                    .tint(.blue)
                    if let reason {
                        Label(reason, systemImage: "info.circle")
                            .font(.subheadline)
                            .foregroundStyle(.primary)
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityIdentifier("end.reason")
                    }
                }
                Notices(id: p.identity)
                Card(title: "Usage") {
                    Fact(label: "CPU", value: "\(p.ticks.formatted()) ticks since start")
                    Fact(label: "Resident Memory", value: Fmt.mem(p.rssKB))
                    Fact(label: "Threads", value: String(p.threads))
                }
                Card(title: "Process Identity") {
                    Fact(label: "State", value: p.state)
                    Fact(label: "UID", value: String(p.uid))
                    Fact(label: "PID", value: String(p.pid))
                    Fact(label: "Start", value: "tick \(String(p.identity.start))")
                    Fact(label: "Boot", value: p.identity.boot)
                    Fact(label: "Managed", value: p.managed ? "Yes, by the operator" : "No")
                    family(p)
                }
                Card(title: "Not Supplied by This Provider") {
                    ForEach(["Command Line", "Executable", "Virtual Memory", "Running Time"], id: \.self) {
                        Fact(label: $0, value: "Unavailable")
                    }
                }
            }
            .padding()
        }
    }

    @ViewBuilder private func family(_ p: Proc) -> some View {
        if let pp = p.parent {
            if let parent = store.procs.first(where: { $0.pid == pp }) {
                FamilyLink(label: "Parent", target: parent, id: "parent.link")
            } else {
                Fact(label: "Parent", value: "PID \(String(pp)), outside this reading")
            }
        } else {
            Fact(label: "Parent", value: "None")
        }
        let kids = store.procs.filter { $0.parent == p.pid }.sorted { $0.pid < $1.pid }
        if kids.isEmpty { Fact(label: "Children", value: "None in this reading") }
        ForEach(kids) { k in FamilyLink(label: "Child", target: k, id: "child.\(k.pid)") }
    }

    private func terminate(_ p: Proc, _ off: Bool) -> some View {
        Button { store.request(.terminate, p) } label: {
            Label("Terminate", systemImage: "xmark.circle").frame(minHeight: 44).contentShape(Rectangle())
        }
        .buttonStyle(.bordered)
        .disabled(off)
        .accessibilityIdentifier("end.terminate")
    }

    private func force(_ p: Proc, _ off: Bool) -> some View {
        Button { store.request(.force, p) } label: {
            Label("Force Terminate", systemImage: "bolt.horizontal.circle").frame(minHeight: 44).contentShape(Rectangle())
        }
        .buttonStyle(.bordered)
        .tint(.red)
        .disabled(off)
        .accessibilityIdentifier("end.force")
    }
}

private struct FamilyLink: View {
    let label: String
    let target: Proc
    let id: String
    @Environment(Store.self) private var store

    var body: some View {
        Button { store.open(target.identity) } label: {
            HStack(alignment: .firstTextBaseline) {
                Text(label).foregroundStyle(.primary)
                Spacer()
                Text("\(target.name) · \(String(target.pid))")
                    .multilineTextAlignment(.trailing)
                    .fixedSize(horizontal: false, vertical: true)
                Image(systemName: "chevron.right").font(.footnote).foregroundStyle(.primary.opacity(0.74))
            }
            .padding(.horizontal, 14).padding(.vertical, 8)
            .frame(minHeight: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(.tint)
        .accessibilityIdentifier(id)
    }
}

/// Results and withdrawn endings stay in the inspector (decision 011).
private struct Notices: View {
    let id: Identity
    @Environment(Store.self) private var store

    var body: some View {
        if let r = store.report, r.identity == id {
            Banner(text: r.text, symbol: r.ok ? "checkmark.circle.fill" : "xmark.octagon.fill", tint: r.ok ? .green : .red, id: "end.result")
        }
        if store.noticeID == id, let n = store.notice {
            Banner(text: n, symbol: "arrow.uturn.backward.circle.fill", tint: .orange, id: "end.withdrawn")
        }
        if store.ending == id {
            ProgressView("Waiting for the provider…").accessibilityIdentifier("end.inflight")
        }
    }
}

struct StatePill: View {
    let state: String

    var body: some View {
        Label(state, systemImage: state == "Running" ? "play.circle.fill" : "moon.circle.fill")
            .font(.caption.weight(.semibold))
            .padding(.horizontal, 10).padding(.vertical, 4)
            .background(Color(.tertiarySystemFill), in: Capsule())
            .accessibilityLabel("State: \(state)")
    }
}
