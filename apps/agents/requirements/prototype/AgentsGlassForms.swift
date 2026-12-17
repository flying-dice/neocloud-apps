// Part of the AgentsGlass prototype; see AgentsGlass.swift for build, run and capture instructions.

import SwiftUI
import UIKit

// MARK: - Sheets: the type picker and the agent form

struct AgentSheet: View {
    @EnvironmentObject var m: Model
    @State var path: [Kind] = []
    @State var detent: PresentationDetent = .large
    /// Tall enough for the three types and the note under them at the default text size (review finding 14).
    static let pickerHeight = PresentationDetent.height(560)
    /// Fleet's picker adds a reason line under Container and Program, so it is taller (not measured; check on capture).
    var pickerDetent: PresentationDetent { m.fleet ? .height(660) : Self.pickerHeight }
    var body: some View {
        NavigationStack(path: $path) {
            Group {
                if let f = m.form, f.editing != nil { AgentFormView() } else { TypePicker(path: $path) }
            }
            .navigationDestination(for: Kind.self) { _ in AgentFormView() }
        }
        .onAppear {
            if let f = m.form, f.editing == nil { path = [f.kind] }
            detent = m.form == nil ? pickerDetent : .large
        }
        .onChange(of: path) { detent = path.isEmpty && m.form?.editing == nil ? pickerDetent : .large }
        .presentationDetents(m.form?.editing == nil && path.isEmpty ? [pickerDetent, .large] : [.large], selection: $detent)
        .interactiveDismissDisabled(m.dirty)
    }
}

struct TypePicker: View {
    @EnvironmentObject var m: Model
    @Binding var path: [Kind]
    var body: some View {
        List {
            Section {
                ForEach(Kind.allCases, id: \.self) { k in
                    // Fleet shows all three types so the choice reads the same, and says why two can't be added here.
                    let reason = m.fleet ? fleetUnavailableReason(k) : nil
                    Button { m.chooseType(k); if m.form?.kind == k { path.append(k) } } label: {
                        HStack(spacing: 14) {
                            AgentTile(agent: Agent(id: 0, kind: k, name: k.title), size: 44).opacity(reason == nil ? 1 : 0.45)
                            VStack(alignment: .leading, spacing: 3) {
                                Text(k.title).font(.headline).foregroundStyle(reason == nil ? Color(uiColor: .label) : Color.sub)
                                Text(k.blurb).font(.subheadline).foregroundStyle(Color.sub).fixedSize(horizontal: false, vertical: true)
                                if let reason {
                                    Label(reason, systemImage: "nosign").font(.footnote).foregroundStyle(Color.sub)
                                        .fixedSize(horizontal: false, vertical: true)
                                }
                            }
                            Spacer(minLength: 0)
                            if reason == nil {
                                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                    .disabled(reason != nil)
                    .accessibilityLabel("\(k.title): \(reason ?? k.blurb)")
                    .accessibilityIdentifier("type.\(k.rawValue)")
                }
            } header: {
                Text("Where does the agent run?")
            } footer: {
                Text(m.fleet ? "You can’t change an agent’s type after you add it. This deployment registers remote agents only."
                     : "You can’t change an agent’s type after you add it.").foregroundStyle(Color.sub)
            }
        }
        .navigationTitle("New Agent")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) { Button(role: .cancel) { m.closeForm() } }
        }
    }
}

struct Footer: View {
    var issue: String?; var note: String? = nil
    var body: some View {
        if let i = issue {
            Label(i, systemImage: "exclamationmark.circle.fill").foregroundStyle(Color(uiColor: Hue.removed))
                .accessibilityLabel("Error: \(i)")
                .onChange(of: i, initial: true) { announce(i) }   // each new message, not only the first
        } else if let n = note { Text(n).foregroundStyle(Color.sub) }
    }
}

struct AgentFormView: View {
    @EnvironmentObject var m: Model
    var f: Binding<AgentForm> { Binding(get: { m.form ?? AgentForm(kind: .remote) }, set: { if m.form != nil { m.form = $0 } }) }   // a late write (keyboard dismissal after Save, Cancel or Remove) must not recreate a closed form
    func issue(_ fields: Field...) -> String? { m.issue.flatMap { fields.contains($0.field) ? $0.text : nil } }
    var removing: Binding<Bool> { Binding(get: { if case .removeAgent = m.alert { return true }; return false }, set: { if !$0 { m.cancelAlert() } }) }
    var body: some View {
        let form = m.form ?? AgentForm(kind: .remote)
        ScrollViewReader { proxy in
        Form {
            if m.engineDown(form.kind) {
                Section {
                    Label("Docker isn’t running, so a container agent can’t be saved. Start Docker and try again.", systemImage: "exclamationmark.triangle.fill")
                        .font(.subheadline).foregroundStyle(Color(uiColor: Hue.request))
                }
            }
            Section {
                HStack(spacing: 14) {
                    AgentTile(agent: Agent(id: 0, kind: form.kind, name: form.name, picture: form.picture), size: 56)
                    VStack(alignment: .leading, spacing: 6) {
                        TextField("Name", text: f.name).font(.title3.weight(.semibold)).accessibilityIdentifier("form.name")
                        if !m.fleet {   // Fleet stores a name, an address and a work folder only (story 020)
                            Button(form.picture == nil ? "Choose Picture…" : "Change Picture…") { m.form?.picture = "picture.png" }.font(.subheadline)
                        }
                    }
                }
                .padding(.vertical, 4)
            } footer: { Footer(issue: issue(.name, .picture)) }

            switch form.kind {
            case .remote:
                Section {
                    LabeledField(label: "Address", prompt: "ws://example.com:5424/acp", text: f.url).accessibilityIdentifier("form.address")
                    if !m.fleet {   // agent credentials need capabilities beyond the Fleet release
                        HStack {
                            Text("Token").frame(width: 92, alignment: .leading)
                            SecureField(form.hadToken && !form.removeToken ? "Unchanged" : "None", text: f.token)
                        }
                        if form.hadToken && !form.removeToken {
                            Button("Remove Token", role: .destructive) { m.form?.removeToken = true }
                        }
                    }
                } header: { Text("Connection") } footer: {
                    Footer(issue: issue(.url, .token), note: m.fleet ? "A ws:// or wss:// address, without a user name or password." : "The token is kept in the keychain and never shown again.")
                }
            case .container:
                Section {
                    HStack {
                        LabeledField(label: "Image", prompt: "ghcr.io/example/agent:1.0", text: f.image)
                        Menu { ForEach(sampleImages, id: \.self) { i in Button(i) { m.form?.image = i } } } label: { Image(systemName: "chevron.up.chevron.down") }
                            .accessibilityLabel("Choose an image Docker has")
                    }
                    LabeledField(label: "Command", prompt: "agent-acp", text: f.command)
                } header: { Text("Container") }
            case .program:
                Section {
                    LabeledField(label: "Command", prompt: "/usr/local/bin/agent-acp", text: f.command)
                } header: { Text("Program") }
            }

            Section {
                LabeledField(label: "Folder", prompt: form.kind == .program ? "/Users/you/Projects" : "/", text: f.folder).accessibilityIdentifier("form.folder")
            } header: { Text("Work Folder") } footer: { Footer(issue: issue(.folder), note: "An absolute folder, starting with /.") }

            if form.kind != .remote {
                Section {
                    ForEach(Array(form.env.enumerated()), id: \.offset) { i, r in
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                TextField("NAME", text: Binding(get: { m.form?.env[safe: i]?.name ?? "" }, set: { m.form?.env[i].name = $0 }))
                                    .font(.body.monospaced()).textInputAutocapitalization(.characters).autocorrectionDisabled()
                                Toggle(isOn: Binding(get: { r.keychain }, set: { m.form?.env[i].keychain = $0 })) { Image(systemName: "key.fill") }
                                    .toggleStyle(.button).buttonStyle(.borderless).accessibilityLabel("From the keychain")
                            }
                            if r.keychain {
                                HStack {
                                    TextField("Service", text: Binding(get: { m.form?.env[safe: i]?.service ?? "" }, set: { m.form?.env[i].service = $0 }))
                                    Text("·").foregroundStyle(Color.sub)
                                    TextField("Account", text: Binding(get: { m.form?.env[safe: i]?.account ?? "" }, set: { m.form?.env[i].account = $0 }))
                                }
                                .font(.subheadline.monospaced()).textInputAutocapitalization(.never).autocorrectionDisabled()
                            } else {
                                TextField("Value", text: Binding(get: { m.form?.env[safe: i]?.value ?? "" }, set: { m.form?.env[i].value = $0 }))
                                    .font(.subheadline.monospaced()).textInputAutocapitalization(.never).autocorrectionDisabled()
                            }
                        }
                        .swipeActions { Button("Delete", role: .destructive) { m.form?.env.remove(at: i) } }
                    }
                    Button("Add Variable", systemImage: "plus") { m.form?.env.append(EnvRow()) }
                } header: { Text("Environment") } footer: { Footer(issue: issue(.env), note: "A secret comes from the keychain by service and account, and is never shown.") }
            }
            if form.kind == .container {
                Section {
                    ForEach(sampleSkills, id: \.self) { s in
                        Button {
                            if let i = m.form?.skills.firstIndex(of: s) { m.form?.skills.remove(at: i) } else { m.form?.skills.append(s) }
                        } label: {
                            HStack {
                                Text(s).foregroundStyle(Color(uiColor: .label))
                                Spacer()
                                if form.skills.contains(s) { Image(systemName: "checkmark").fontWeight(.semibold).foregroundStyle(Color.tint) }
                            }
                        }
                        .accessibilityAddTraits(form.skills.contains(s) ? .isSelected : [])
                    }
                } header: { Text("Skills") } footer: { Text("Chosen skills are placed in \(form.skillsDir).").foregroundStyle(Color.sub) }
            }
            if !m.fleet {
            Section {
                ForEach(Array(form.mcp.enumerated()), id: \.offset) { i, s in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            TextField("Name", text: Binding(get: { m.form?.mcp[safe: i]?.name ?? "" }, set: { m.form?.mcp[i].name = $0 }))
                                .textInputAutocapitalization(.never).autocorrectionDisabled()
                            Picker("Kind", selection: Binding(get: { s.stdio }, set: { m.form?.mcp[i].stdio = $0 })) {
                                Text("Program").tag(true); Text("Web").tag(false)
                            }
                            .pickerStyle(.segmented).fixedSize()
                        }
                        TextField(s.stdio ? "Command" : "https://example.com/mcp",
                                  text: Binding(get: { (s.stdio ? m.form?.mcp[safe: i]?.command : m.form?.mcp[safe: i]?.url) ?? "" },
                                                set: { if s.stdio { m.form?.mcp[i].command = $0 } else { m.form?.mcp[i].url = $0 } }))
                            .font(.subheadline.monospaced()).textInputAutocapitalization(.never).autocorrectionDisabled()
                    }
                    .swipeActions { Button("Delete", role: .destructive) { m.form?.mcp.remove(at: i) } }
                }
                Button("Add Server", systemImage: "plus") { m.form?.mcp.append(McpServer()) }
            } header: { Text("MCP Servers") } footer: { Footer(issue: issue(.mcp)) }
            }

            if let id = form.editing {
                Section {
                    Button("Remove Agent", role: .destructive) { m.alert = .removeAgent(id) }
                        .frame(maxWidth: .infinity)
                        .accessibilityIdentifier("form.remove")
                        // Named by the stored name, so a renamed draft can't make the question name another agent.
                        .confirmationDialog("Remove \(m.agent(id)?.name ?? form.name)?", isPresented: removing, titleVisibility: .visible) {
                            Button("Remove Agent", role: .destructive) { m.removeAgent(id) }
                            Button("Cancel") { m.cancelAlert() }
                        } message: { Text(m.fleet ? fleetRemoveMessage : removeAgentMessage(form.kind)) }
                }
                .id("remove")
            }
        }
        .onAppear { if case .removeAgent = m.alert { proxy.scrollTo("remove", anchor: .bottom) } }
        .onChange(of: m.alert) { if case .removeAgent = m.alert { withAnimation { proxy.scrollTo("remove", anchor: .bottom) } } }
        }
        .navigationTitle(form.title)
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(true)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button(role: .cancel) { m.cancelForm() }
                    .accessibilityIdentifier("form.cancel")
                    .confirmationDialog("Discard your changes?", isPresented: $m.discard, titleVisibility: .hidden) {
                        Button("Discard Changes", role: .destructive) { m.closeForm() }
                        Button("Keep Editing") { m.discard = false }
                    }
            }
            ToolbarItem(placement: .confirmationAction) {
                Button(role: .confirm) { m.saveForm() }.disabled(!m.canSave).keyboardShortcut("s").tint(Color(uiColor: Hue.prominent))
                    .accessibilityIdentifier("form.save")
            }
        }
    }
}

/// A one-line field with its label; long values scroll inside the field and are kept whole (decision 013).
struct LabeledField: View {
    var label: String; var prompt: String; @Binding var text: String
    var body: some View {
        HStack {
            Text(label).frame(width: 92, alignment: .leading)
            TextField(prompt, text: $text).textInputAutocapitalization(.never).autocorrectionDisabled()
        }
        .accessibilityElement(children: .contain)
    }
}

// MARK: - Root

struct AgentsRoot: View {
    @EnvironmentObject var m: Model
    @Environment(\.horizontalSizeClass) var windowClass
    var selection: Binding<Sel?> {
        Binding(get: { m.openChat.map { .chat($0) } ?? m.blankAgent.map { .agent($0) } },
                set: { s in
                    switch s {
                    case .agent(let a): m.selectAgent(a)
                    case .chat(let c): m.selectChat(c)
                    case nil: m.stash(); m.openChat = nil; m.blankAgent = nil; m.column = .sidebar
                    }
                })
    }
    var compactColumn: Binding<NavigationSplitViewColumn> {
        Binding(get: { m.column == .detail ? .detail : .sidebar }, set: { m.column = $0 == .detail ? .detail : .sidebar })
    }
    var sheet: Binding<Bool> { Binding(get: { m.picker || m.form != nil }, set: { if !$0 { m.closeForm() } }) }
    var body: some View {
        NavigationSplitView(preferredCompactColumn: compactColumn) {
            Sidebar(selection: selection)
                .navigationSplitViewColumnWidth(min: 300, ideal: 340, max: 400)
        } detail: {
            if m.openChat != nil || m.blankAgent != nil { ChatView() } else { EmptyDetail() }
        }
        .tint(.tint)
        .environment(\.splitCollapsed, windowClass == .compact)
        .sheet(isPresented: sheet) { AgentSheet().environmentObject(m) }
    }
}

let presentationKeys: Set<String> = ["info", "discard", "delete-chat", "delete-container-chat", "stop-bg", "remove-agent", "remove-remote"]

@MainActor func launch(_ m: Model, script: String) {
    // One model serves every scene (the plist allows several): the script runs once.
    guard !m.launched else { return }
    m.launched = true
    let tokens = script.split(separator: ",").map(String.init)
    let isLate = { (t: String) in presentationKeys.contains(String(t.split(separator: ":").first ?? "")) }
    m.apply(script: tokens.filter { !isLate($0) && $0 != "permission2" }.joined(separator: ","))
    if tokens.contains("permission2"), let id = m.openChat {
        // The first is selected initially. Next request lets the person answer the second independently.
        m.transcripts[id, default: []] += [.tool("Read package.json"),
            .permission(PermissionRequest(title: "Write src/session.ts?", detail: "src/session.ts (+6 −3)", options: [
                PermissionOption(id: "once", label: "Allow Once", allow: true, kind: .allowOnce), PermissionOption(id: "no", label: "Refuse", allow: false, kind: .rejectOnce)]))]
    }
    if tokens.last == "col:sidebar" { m.stash(); m.openChat = nil; m.blankAgent = nil }
    let late = tokens.filter(isLate)
    guard !late.isEmpty else { return }
    // A removal is asked from the agent's form, so open the form first (it is the question's anchor).
    if late.contains("remove-agent") && m.form == nil { m.startEdit(1) }
    if late.contains("remove-remote") && m.form == nil { m.startEdit(m.defaultRemoteId()) }
    DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { m.apply(script: late.joined(separator: ",")) }
}
