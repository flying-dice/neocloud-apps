// A container's settings (stories 007, 008, 009, 011), as Contacts' New Contact form: Cancel and Create (or Save) in the
// bar, each setting a field with its small label above, repeating settings with a red − and a green ⊕ "add" row. A
// problem is one sentence under its group, and only the field at fault turns red.
import SwiftUI

struct Pair: Hashable { var name = ""; var value = "" }
struct PortDraft: Hashable { var address = ""; var host = ""; var container = ""; var proto = "tcp" }
struct MountDraft: Hashable { var volume = true; var source = ""; var target = ""; var readOnly = false }

/// What the form holds, as typed.
struct Draft: Equatable {
    var image = "", name = "", command = "", entrypoint = ""
    var variables: [Pair] = [], ports: [PortDraft] = [], mounts: [MountDraft] = [], labels: [Pair] = []
    var publishAll = false
    var network = "bridge", restart = "no", retries = ""
    var workdir = "", user = "", hostname = ""
    var start = true

    init(_ c: Container, start: Bool) {
        image = c.image; name = c.name; command = c.command; entrypoint = c.entrypoint
        variables = c.variables.map { Pair(name: $0.name, value: $0.value) }
        labels = c.labels.map { Pair(name: $0.name, value: $0.value) }
        ports = c.ports.map { PortDraft(address: $0.address, host: $0.host.map(String.init) ?? "", container: String($0.container), proto: $0.proto) }
        mounts = c.mounts.map { MountDraft(volume: $0.volume, source: $0.source, target: $0.target, readOnly: $0.readOnly) }
        network = c.networks.first ?? "bridge"; restart = c.restart; retries = c.retries.map(String.init) ?? ""
        workdir = c.workdir; user = c.user; hostname = c.hostname
        self.start = start
    }

    /// Each problem by the field at fault (story 011): "name", "port.<i>.host", "port.<i>.container", "workdir"…
    func problems(taken: [String]) -> [String: String] {
        var out: [String: String] = [:]
        if !image.isEmpty && !Rules.validReference(image) {
            out["image"] = "“\(image)” isn’t an image reference: lowercase letters, digits, “.”, “_”, “-” and “/”, then an optional “:tag”."
        }
        if !name.isEmpty {
            if !Rules.validName(name) { out["name"] = Rules.nameRule }
            else if taken.contains(name) { out["name"] = "“\(name)” is already a container’s name." }
        }
        let filled = ports.indices.filter { !ports[$0].host.isEmpty || !ports[$0].container.isEmpty || !ports[$0].address.isEmpty }
        for (n, i) in filled.enumerated() {
            let p = ports[i], at = "Port \(n + 1) of \(filled.count): "
            if !Rules.validPort(p.container) { out["port.\(i).container"] = at + "the container port is a number from 1 to 65535." }
            else if !p.host.isEmpty && !Rules.validPort(p.host) { out["port.\(i).host"] = at + "the host port is a number from 1 to 65535, or empty." }
        }
        if let clash = Rules.clashingPort(filled.map { (ports[$0].host, ports[$0].proto) }), out["port.\(filled[clash]).host"] == nil {
            let i = filled[clash]
            out["port.\(i).host"] = "Port \(clash + 1) of \(filled.count): host port \(ports[i].host)/\(ports[i].proto) is already used by another port."
        }
        if !workdir.isEmpty && !workdir.hasPrefix("/") { out["workdir"] = "The working folder is a whole path, starting with “/”." }
        if restart == "on-failure" && !retries.isEmpty && Int(retries) == nil { out["retries"] = "Retries is a whole number, or empty." }
        return out
    }
}

enum FormMode { case create, edit, duplicate }

struct ContainerFormView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let mode: FormMode
    let original: Container
    @State private var draft: Draft
    @State private var showValues = false
    @State private var confirmingRecreate = false
    @State private var confirmingDiscard = false
    @State private var failure: Failure?
    @FocusState private var imageFocused: Bool

    init(mode: FormMode, original: Container) {
        self.mode = mode
        self.original = original
        var d = Draft(original, start: mode == .create || (mode == .edit && original.state.isUp))
        if mode == .duplicate { d.start = false }
        let args = ProcessInfo.processInfo.arguments
        // -recreate: a changed command, then Save (story 008). -create-failure: a name Docker refuses (story 007).
        if args.contains("-recreate") { d.command = "postgres -c max_connections=200" }
        if args.contains("-create-failure") { d.image = "nginx:1.27"; d.name = "web" }
        if args.contains("-invalid") {
            d.image = "postgres:17"; d.name = "-db"
            d.ports = [PortDraft(host: "5432", container: "5432"), PortDraft(host: "5432", container: "5433"), PortDraft(container: "70000")]
        }
        _draft = State(initialValue: d)
    }

    var body: some View {
        let problems = draft.problems(taken: store.containers.filter { $0.id != original.id }.map(\.name))
        NavigationStack {
            Form {
                identitySection(problems)
                commandSection
                pairs("Environment", noun: "variable", items: $draft.variables, secret: true)
                portsSection(problems)
                mountsSection
                runSection(problems)
                pairs("Labels", noun: "label", items: $draft.labels, secret: false)
                advancedSection(problems)
                startSection
            }
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
            .scrollBounceBehavior(.basedOnSize)
            // A new container opens ready to use: the image field focused (STYLE-GUIDE rule 16).
            .onAppear {
                if mode == .create && draft.image.isEmpty { imageFocused = true }
                let args = ProcessInfo.processInfo.arguments
                if args.contains("-recreate") || args.contains("-create-failure") {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { if mode == .edit { confirmingRecreate = true } else { create() } }
                }
            }
            .navigationTitle(mode == .create ? "New Container" : mode == .edit ? "Edit Container" : "Duplicate Container")
            .navigationBarTitleDisplayMode(.inline)
            .interactiveDismissDisabled(draft != Draft(original, start: draft.start))
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if draft != Draft(original, start: draft.start) && mode != .duplicate { confirmingDiscard = true } else { dismiss() } }
                }
                ToolbarItem(placement: .confirmationAction) {
                    // Unavailable until the image is filled in and nothing is wrong (story 011).
                    Button(mode == .edit ? "Save" : "Create") { if mode == .edit { confirmingRecreate = true } else { create() } }
                        .fontWeight(.semibold)
                        .disabled(draft.image.isEmpty || !problems.isEmpty || (mode == .edit && draft == Draft(original, start: draft.start)))
                }
            }
            .confirmationDialog("Recreate “\(original.name)”?", isPresented: $confirmingRecreate, titleVisibility: .visible) {
                Button("Recreate") { create() }
            } message: { Text("Saving removes the container and makes it again. Anything it wrote outside a volume or a mounted folder is lost.") }
            .confirmationDialog("", isPresented: $confirmingDiscard) {
                Button("Discard Changes", role: .destructive) { dismiss() }
                Button("Keep Editing", role: .cancel) {}
            } message: { Text("Are you sure you want to discard your changes?") }
            .alert(failure?.title ?? "", isPresented: Binding(get: { failure != nil }, set: { if !$0 { failure = nil } }), presenting: failure) { f in
                Button("Copy") { UIPasteboard.general.string = f.words }
                Button("OK") {}.keyboardShortcut(.defaultAction)
            } message: { f in Text(f.words) }
        }
    }

    private func create() {
        // A name in use on the host Docker refuses: the form keeps every value (story 007).
        if draft.name == "web" {
            failure = Failure(title: "Couldn’t Create “web”", words: "Error response from daemon: Conflict. The container name \"/web\" is already in use.")
            return
        }
        var c = original
        c.image = draft.image
        c.name = draft.name.isEmpty ? "eager_hopper" : draft.name
        c.command = draft.command; c.entrypoint = draft.entrypoint
        c.ports = draft.ports.compactMap { p in Int(p.container).map { Port(address: p.address, host: Int(p.host), container: $0, proto: p.proto) } }
        c.variables = draft.variables.filter { !$0.name.isEmpty }.map { Variable(name: $0.name, value: $0.value) }
        c.state = draft.start ? .running : .created
        c.status = draft.start ? "Up less than a second" : "Created"
        store.save(c)
        // The new container is the one in front (story 007), in a list that holds it: a copy made in a stack isn't part
        // of the Compose project, so the person is taken to All Containers with it open.
        if let place = store.place, !store.containers(in: place).contains(where: { $0.id == c.id }) {
            store.place = .all
            DispatchQueue.main.async { store.selection = .container(c.id) }   // after the list has moved
        } else {
            store.selection = .container(c.id)
        }
        dismiss()
    }

    // MARK: The groups

    private func identitySection(_ problems: [String: String]) -> some View {
        Section {
            labelled("image", problem: problems["image"]) {
                HStack {
                    TextField("postgres:17", text: $draft.image).focused($imageFocused).accessibilityLabel("Image")
                    // An image the Docker already holds, without typing it (story 007).
                    Menu {
                        ForEach(store.images.compactMap(\.reference), id: \.self) { ref in Button(ref) { draft.image = ref } }
                    } label: { Image(systemName: "chevron.up.chevron.down") }
                        .accessibilityLabel("Choose Image")
                }
            }
            labelled("name", problem: problems["name"]) {
                TextField(mode == .edit ? original.name : "Docker makes one up", text: $draft.name).disabled(mode == .edit).accessibilityLabel("Name")
            }
        } footer: { problemText(problems["image"] ?? problems["name"]) }
    }

    private var commandSection: some View {
        Section {
            labelled("command") { TextField("As the image says", text: $draft.command).monospaced().accessibilityLabel("Command") }
            labelled("entrypoint") { TextField("As the image says", text: $draft.entrypoint).monospaced().accessibilityLabel("Entrypoint") }
        }
    }

    private func runSection(_ problems: [String: String]) -> some View {
        Section {
            Picker("Network", selection: $draft.network) {
                ForEach(store.networks.filter { $0.name != "none" }.map(\.name), id: \.self) { Text($0).tag($0) }
            }
            Picker("Restart", selection: $draft.restart) {
                Text("Never").tag("no"); Text("Always").tag("always")
                Text("Unless Stopped").tag("unless-stopped"); Text("On Failure").tag("on-failure")
            }
            if draft.restart == "on-failure" {
                labelled("retries", problem: problems["retries"]) { TextField("No limit", text: $draft.retries).keyboardType(.numberPad).accessibilityLabel("Retries") }
            }
        } footer: { problemText(problems["retries"]) }
    }

    private func advancedSection(_ problems: [String: String]) -> some View {
        Section {
            labelled("working folder", problem: problems["workdir"]) { TextField("As the image says", text: $draft.workdir).monospaced().accessibilityLabel("Working Folder") }
            labelled("user") { TextField("As the image says", text: $draft.user).accessibilityLabel("User") }
            labelled("host name") { TextField("The container’s ID", text: $draft.hostname).accessibilityLabel("Host Name") }
        } header: { Text("Advanced") } footer: { problemText(problems["workdir"]) }
    }

    private var startSection: some View {
        Section {
            Toggle(mode == .edit ? "Start After Saving" : "Start Now", isOn: $draft.start)
        } footer: {
            switch mode {
            case .create: EmptyView()
            case .edit: Text("Saving removes “\(original.name)” and makes it again. Anything it wrote outside a volume or a mounted folder is lost.")
            case .duplicate: Text("The copy shares the original’s named volumes and folders, so it doesn’t start until you choose.")
            }
        }
    }

    // MARK: The repeating groups

    private func portsSection(_ problems: [String: String]) -> some View {
        Section {
            ForEach(draft.ports.indices, id: \.self) { i in
                HStack(alignment: .top, spacing: 12) {
                    minus("Remove port") { draft.ports.remove(at: i) }
                    VStack(alignment: .leading, spacing: 6) {
                        HStack(spacing: 8) {
                            TextField("Host", text: $draft.ports[i].host).keyboardType(.numberPad).monospacedDigit()
                                .foregroundStyle(problems["port.\(i).host"] == nil ? Color.primary : .red)
                                .frame(maxWidth: 80).accessibilityLabel("Host port")
                            Image(systemName: "arrow.right").foregroundStyle(.secondary).font(.footnote).accessibilityHidden(true)
                            TextField("Container", text: $draft.ports[i].container).keyboardType(.numberPad).monospacedDigit()
                                .foregroundStyle(problems["port.\(i).container"] == nil ? Color.primary : .red)
                                .accessibilityLabel("Container port")
                            Picker("Protocol", selection: $draft.ports[i].proto) { Text("TCP").tag("tcp"); Text("UDP").tag("udp") }
                                .labelsHidden().pickerStyle(.menu).fixedSize()
                        }
                        TextField("Every host address", text: $draft.ports[i].address).font(.subheadline).accessibilityLabel("Host address")
                    }
                }
            }
            add("add port") { draft.ports.append(PortDraft()) }
            Toggle("Publish Every Exposed Port", isOn: $draft.publishAll)
        } header: {
            Text("Ports")
        } footer: {
            let found = draft.ports.indices.compactMap { problems["port.\($0).container"] ?? problems["port.\($0).host"] }
            problemText(found.isEmpty ? nil : found.joined(separator: "\n"))
        }
    }

    private var mountsSection: some View {
        Section("Mounts") {
            ForEach(draft.mounts.indices, id: \.self) { i in
                HStack(alignment: .top, spacing: 12) {
                    minus("Remove mount") { draft.mounts.remove(at: i) }
                    VStack(alignment: .leading, spacing: 6) {
                        Picker("Kind", selection: $draft.mounts[i].volume) { Text("Volume").tag(true); Text("Folder").tag(false) }
                            .pickerStyle(.segmented)
                        TextField(draft.mounts[i].volume ? "Volume name" : "/folder/on/the/host", text: $draft.mounts[i].source).monospaced()
                            .accessibilityLabel("Source")
                        TextField("/path/in/the/container", text: $draft.mounts[i].target).monospaced().accessibilityLabel("Target")
                        Toggle("Read-Only", isOn: $draft.mounts[i].readOnly)
                    }
                }
            }
            add("add mount") { draft.mounts.append(MountDraft()) }
        }
    }

    /// Variables and labels: a name and a value per row. Variables' values are dots until Show Values (story 007).
    private func pairs(_ title: String, noun: String, items: Binding<[Pair]>, secret: Bool) -> some View {
        Section {
            ForEach(items.wrappedValue.indices, id: \.self) { i in
                HStack(spacing: 12) {
                    minus("Remove \(noun)") { items.wrappedValue.remove(at: i) }
                    TextField("NAME", text: items[i].name).monospaced().frame(maxWidth: 150).accessibilityLabel("\(noun.capitalized) name")
                    if secret && !showValues {
                        SecureField("value", text: items[i].value).accessibilityLabel("\(noun.capitalized) value")
                    } else {
                        TextField("value", text: items[i].value).monospaced().accessibilityLabel("\(noun.capitalized) value")
                    }
                }
            }
            add("add \(noun)") { items.wrappedValue.append(Pair()) }
        } header: {
            HStack {
                Text(title)
                Spacer()
                if secret && !items.wrappedValue.isEmpty {
                    Button(showValues ? "Hide Values" : "Show Values") { showValues.toggle() }.font(.subheadline).textCase(nil)
                }
            }
        }
    }

    // MARK: Pieces

    /// A field with its label small above it, as Contacts' edit form; the label turns red with the field at fault.
    private func labelled<Content: View>(_ label: String, problem: String? = nil, @ViewBuilder _ content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.subheadline).foregroundStyle(problem == nil ? Color.accentColor : .red)
            content().foregroundStyle(problem == nil ? Color.primary : .red)
        }
        .padding(.vertical, 2)
    }

    @ViewBuilder private func problemText(_ problem: String?) -> some View {
        if let problem { Text(problem).foregroundStyle(.red) }
    }

    private func minus(_ label: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) { Image(systemName: "minus.circle.fill").font(.title3).foregroundStyle(.white, .red) }
            .buttonStyle(.borderless).accessibilityLabel(label)
    }

    private func add(_ title: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Image(systemName: "plus.circle.fill").font(.title3).foregroundStyle(.white, .green)
                Text(title).foregroundStyle(.primary)
            }
        }
    }
}
