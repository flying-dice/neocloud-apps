// Docker's resources and the app's recipes: each one's card (decision 008), and the sheets that make one (Pull Image,
// New Volume, New Network, a recipe).
import SwiftUI

// MARK: - Images (stories 012, 013)

struct ImageCardView: View {
    @Environment(Store.self) private var store
    let image: DockerImage
    @Binding var sheet: SheetRoute?
    @State private var removing = false
    @State private var refused: String?

    var body: some View {
        List {
            Section {
                CardHeader(title: image.reference ?? "Dangling image", subtitle: "\(megabytes(image.size)) · \(image.age)") {
                    PlaceTile(symbol: Place.images.symbol, tint: image.reference == nil ? .danglingTile : .imageTile, size: 64)
                }
                .listRowBackground(Color.clear)
            }
            Section {
                FieldRow(label: "digest", value: image.digest, mono: true)
                FieldRow(label: "size", value: megabytes(image.size))
                FieldRow(label: "created", value: image.age.prefix(1).uppercased() + image.age.dropFirst())
            }
            Section("Used By") {
                if image.users.isEmpty { Text("No containers").foregroundStyle(.secondary) }
                ForEach(image.users, id: \.self) { name in
                    let c = store.container(named: name)
                    HStack(spacing: 12) {
                        if let c { StateTile(state: c.state, size: 24) }
                        Text(name).lineLimit(1).truncationMode(.middle)
                    }
                }
            }
            Section {
                Button("New Container") { sheet = .newContainer(image.reference) }.disabled(image.reference == nil)
            }
            Section {
                Button("Remove Image", role: .destructive, action: remove)
            }
        }
        .cardList()
        .cardTitle(image.reference ?? "Dangling image")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Remove “\(image.reference ?? "dangling image")”?", isPresented: $removing, titleVisibility: .visible) {
            Button(image.users.isEmpty ? "Remove Image" : "Remove Anyway", role: .destructive) {
                store.images.removeAll { $0.id == image.id }; store.selection = nil
            }
        } message: {
            Text(image.users.isEmpty ? "Docker pulls it again when a container needs it."
                 : "Stopped containers use it: \(image.users.joined(separator: ", ")). They can’t start again until it’s back.")
        }
        .alert("Can’t Remove “\(image.reference ?? "")”", isPresented: Binding(get: { refused != nil }, set: { if !$0 { refused = nil } })) {
            Button("OK") {}
        } message: { Text("“\(refused ?? "")” is running and uses it. Stop the container first.") }
        .onAppear { if ProcessInfo.processInfo.arguments.contains("-remove") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.8, execute: remove) } }
    }

    /// Never while a running container uses it, even by force (story 013): say which, with only OK. Otherwise ask.
    private func remove() {
        if let running = store.runningUser(of: image) { refused = running } else { removing = true }
    }
}

/// Pull Image (story 012): a reference, checked before anything starts. Pull sits where Create does.
struct PullImageView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var reference = ProcessInfo.processInfo.arguments.contains("-invalid") ? "Postgres:17" : ""
    @FocusState private var focused: Bool
    var body: some View {
        let invalid = !reference.isEmpty && !Rules.validReference(reference)
        NavigationStack {
            Form {
                Section {
                    LabeledContent("Image") {
                        TextField("postgres:17", text: $reference).foregroundStyle(invalid ? .red : .primary)
                            .textInputAutocapitalization(.never).autocorrectionDisabled().focused($focused)
                    }
                } footer: {
                    if invalid { Text("“\(reference)” isn’t an image reference: lowercase letters, digits, “.”, “_”, “-” and “/”, then an optional “:tag”.").foregroundStyle(.red) }
                    else { Text("From Docker Hub, unless the reference names another registry. Without a tag, Docker pulls “latest”.") }
                }
            }
            .onAppear { focused = true }
            .navigationTitle("Pull Image")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Pull") { store.cancelledPull = nil; store.pulling = (reference, 0.05); store.place = .images; dismiss() }
                        .fontWeight(.semibold).disabled(reference.isEmpty || invalid || store.pulling?.reference == reference)
                }
            }
        }
    }
}

// MARK: - Volumes (story 015)

struct VolumeCardView: View {
    @Environment(Store.self) private var store
    let volume: Volume
    @State var removing = false
    @State var refused = false
    var body: some View {
        List {
            Section {
                CardHeader(title: volume.name, subtitle: "\(volume.driver) · created \(volume.created)") {
                    PlaceTile(symbol: Place.volumes.symbol, tint: .volumeTile, size: 64)
                }
                .listRowBackground(Color.clear)
            }
            Section {
                FieldRow(label: "data", value: volume.mountpoint, mono: true)
                FieldRow(label: "driver", value: volume.driver)
                if volume.anonymous { FieldRow(label: "name", value: "Made up by Docker") }
            }
            Section("Used By") {
                if volume.users.isEmpty { Text("No containers").foregroundStyle(.secondary) }
                ForEach(volume.users, id: \.self) { Text($0) }
            }
            Section {
                Button("Remove Volume", role: .destructive, action: remove)
            }
        }
        .cardList()
        .cardTitle(volume.name)
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Remove “\(volume.name)”?", isPresented: $removing, titleVisibility: .visible) {
            Button("Remove Volume", role: .destructive) { store.volumes.removeAll { $0.name == volume.name }; store.selection = nil }
        } message: { Text("Its data is deleted. You can’t undo this.") }
        .alert("Can’t Remove “\(volume.name)”", isPresented: $refused) { Button("OK") {} } message: {
            Text("It’s in use by \(volume.users.joined(separator: ", ")). Remove those containers first.")
        }
        .onAppear { if ProcessInfo.processInfo.arguments.contains("-remove") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.8, execute: remove) } }
    }
}

extension VolumeCardView {
    /// A volume in use is refused, naming the containers; otherwise ask, saying its data goes (story 015).
    func remove() { if volume.users.isEmpty { removing = true } else { refused = true } }
}

struct NewVolumeView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var driver = "local"
    @State private var labels: [Pair] = []
    @FocusState private var focused: Bool
    var body: some View {
        let invalid = !name.isEmpty && !Rules.validName(name)
        NavigationStack {
            Form {
                Section {
                    LabeledContent("Name") {
                        TextField("Docker makes one up", text: $name).foregroundStyle(invalid ? .red : .primary).focused($focused)
                    }
                } footer: { if invalid { Text(Rules.nameRule).foregroundStyle(.red) } }
                Section { Picker("Driver", selection: $driver) { Text("local").tag("local") } }
                LabelsSection(labels: $labels)
            }
            .textInputAutocapitalization(.never).autocorrectionDisabled()
            .onAppear { focused = true }
            .navigationTitle("New Volume")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Create") {
                        let v = Volume(name: name.isEmpty ? "4b1e9d07a2c35f68" : name, created: "now", anonymous: name.isEmpty)
                        store.volumes.append(v); store.selection = .volume(v.name); dismiss()
                    }
                    .fontWeight(.semibold).disabled(invalid)
                }
            }
        }
    }
}

// MARK: - Networks (story 016)

struct NetworkCardView: View {
    @Environment(Store.self) private var store
    let network: Network
    @State private var removing = false
    @State private var refused: String?
    var body: some View {
        List {
            Section {
                CardHeader(title: network.name, subtitle: [network.driver, network.subnet].filter { !$0.isEmpty }.joined(separator: " · ")) {
                    PlaceTile(symbol: Place.networks.symbol, tint: .networkTile, size: 64)
                }
                .listRowBackground(Color.clear)
            }
            Section {
                FieldRow(label: "driver", value: network.driver)
                if !network.subnet.isEmpty { FieldRow(label: "subnet", value: network.subnet, mono: true) }
                if !network.gateway.isEmpty { FieldRow(label: "gateway", value: network.gateway, mono: true) }
                FieldRow(label: "internal", value: network.isInternal ? "Yes: no way out to other networks" : "No")
                FieldRow(label: "attachable", value: network.attachable ? "Yes" : "No")
            }
            Section("Containers") {
                if network.containers.isEmpty { Text("No containers").foregroundStyle(.secondary) }
                ForEach(network.containers, id: \.self) { name in
                    HStack(spacing: 12) {
                        if let c = store.container(named: name) { StateTile(state: c.state, size: 24) }
                        Text(name)
                    }
                }
            }
            Section {
                if network.builtIn {
                    // Docker's own: not offered, and said why (story 016).
                    Text("Docker’s own network. It can’t be removed.").foregroundStyle(.secondary)
                } else {
                    Button("Remove Network", role: .destructive, action: remove)
                }
            }
        }
        .cardList()
        .cardTitle(network.name)
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Remove “\(network.name)”?", isPresented: $removing, titleVisibility: .visible) {
            Button("Remove Network", role: .destructive) { store.networks.removeAll { $0.name == network.name }; store.selection = nil }
        }
        .alert("Can’t Remove “\(network.name)”", isPresented: Binding(get: { refused != nil }, set: { if !$0 { refused = nil } })) {
            Button("OK") {}
        } message: { Text("“\(refused ?? "")” is running on it. Stop the container first.") }
        .onAppear { if ProcessInfo.processInfo.arguments.contains("-remove") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.8, execute: remove) } }
    }

    /// Refused while a running container is on it, naming the container (story 016); otherwise ask.
    private func remove() {
        if let running = network.containers.first(where: { store.container(named: $0)?.state.isUp == true }) { refused = running }
        else { removing = true }
    }
}

struct NewNetworkView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var driver = "bridge"
    @State private var subnet = ProcessInfo.processInfo.arguments.contains("-invalid") ? "10.20.0.0"
        : ProcessInfo.processInfo.arguments.contains("-bad-gateway") ? "10.20.0.0/16" : ""
    @State private var gateway = ProcessInfo.processInfo.arguments.contains("-invalid") || ProcessInfo.processInfo.arguments.contains("-bad-gateway") ? "10.30.0.1" : ""
    @State private var isInternal = false
    @State private var attachable = false
    @State private var labels: [Pair] = []
    @FocusState private var focused: Bool
    var body: some View {
        let badName = !name.isEmpty && !Rules.validName(name)
        let badSubnet = !subnet.isEmpty && !Rules.validSubnet(subnet)
        // Only the setting at fault is marked (story 011): a gateway is judged only against a valid subnet.
        let badGateway = !gateway.isEmpty && !badSubnet && (subnet.isEmpty || !Rules.gateway(gateway, isInside: subnet))
        NavigationStack {
            Form {
                Section {
                    LabeledContent("Name") {
                        TextField("backend", text: $name).foregroundStyle(badName ? .red : .primary).focused($focused)
                    }
                } footer: { if badName { Text(Rules.nameRule).foregroundStyle(.red) } }
                Section {
                    Picker("Driver", selection: $driver) { ForEach(["bridge", "overlay", "macvlan"], id: \.self) { Text($0).tag($0) } }
                }
                Section {
                    LabeledContent("Subnet") {
                        TextField("10.20.0.0/16", text: $subnet).multilineTextAlignment(.trailing).foregroundStyle(badSubnet ? .red : .primary).accessibilityLabel("Subnet")
                    }
                    LabeledContent("Gateway") {
                        TextField("10.20.0.1", text: $gateway).multilineTextAlignment(.trailing).foregroundStyle(badGateway ? .red : .primary).accessibilityLabel("Gateway")
                    }
                } header: { Text("Addresses") } footer: {
                    if badSubnet { Text("A subnet looks like 10.20.0.0/16.").foregroundStyle(.red) }
                    else if badGateway { Text(subnet.isEmpty ? "A gateway needs a subnet." : "The gateway must lie inside \(subnet).").foregroundStyle(.red) }
                    else { Text("Leave both empty and Docker chooses.") }
                }
                Section {
                    Toggle("Internal", isOn: $isInternal)
                    Toggle("Attachable", isOn: $attachable)
                } footer: { Text("An internal network has no way out to other networks. Any container can join an attachable one.") }
                LabelsSection(labels: $labels)
            }
            .textInputAutocapitalization(.never).autocorrectionDisabled()
            .onAppear { if !["-invalid", "-bad-gateway"].contains(where: ProcessInfo.processInfo.arguments.contains) { focused = true } }
            .navigationTitle("New Network")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Create") {
                        store.networks.append(Network(name: name, driver: driver, subnet: subnet, gateway: gateway, isInternal: isInternal, attachable: attachable))
                        store.selection = .network(name); dismiss()
                    }
                    .fontWeight(.semibold).disabled(name.isEmpty || badName || badSubnet || badGateway)
                }
            }
        }
    }
}

/// Labels: a name and a value per row, with − and ⊕ add label.
struct LabelsSection: View {
    @Binding var labels: [Pair]
    var body: some View {
        Section("Labels") {
            ForEach(labels.indices, id: \.self) { i in
                HStack(spacing: 12) {
                    Button { labels.remove(at: i) } label: { Image(systemName: "minus.circle.fill").font(.title3).foregroundStyle(.white, .red) }
                        .buttonStyle(.borderless).accessibilityLabel("Remove label")
                    TextField("name", text: $labels[i].name).monospaced().accessibilityLabel("Label name")
                    TextField("value", text: $labels[i].value).monospaced().accessibilityLabel("Label value")
                }
            }
            Button { labels.append(Pair()) } label: {
                HStack(spacing: 12) {
                    Image(systemName: "plus.circle.fill").font(.title3).foregroundStyle(.white, .green)
                    Text("add label").foregroundStyle(.primary)
                }
            }
        }
    }
}

// MARK: - Recipes (stories 014, 023)

struct RecipeCardView: View {
    @Environment(Store.self) private var store
    let recipeID: Int
    @Binding var sheet: SheetRoute?
    @State private var removing = false

    var body: some View {
        if let i = store.recipes.firstIndex(where: { $0.id == recipeID }) {
            let recipe = store.recipes[i]
            List {
                Section {
                    CardHeader(title: recipe.name, subtitle: recipe.summary) {
                        PlaceTile(symbol: Place.recipes.symbol, tint: .recipeTile, size: 64)
                    } tiles: {
                        ActionTiles {
                            // One build per recipe at a time; while it runs, build becomes cancel (story 023). A cancelled
                            // build says so and records no failure.
                            if recipe.building && store.can(.build) {
                                ActionTile(title: "cancel", symbol: "xmark.circle.fill") {
                                    store.recipes[i].building = false; store.recipes[i].cancelled = true
                                    store.recipes[i].output.append("Cancelled.")
                                }
                            } else {
                                ActionTile(title: "build", symbol: "hammer.fill", enabled: store.can(.build)) {
                                    store.recipes[i].building = true; store.recipes[i].cancelled = false
                                    store.recipes[i].output = ["#1 [internal] load build definition from Dockerfile"]
                                }
                            }
                            ActionTile(title: "output", symbol: "doc.text.fill", enabled: !recipe.output.isEmpty) { store.path.append(.output(recipe.id)) }
                            ActionTile(title: "new container", symbol: "plus.circle.fill", enabled: recipe.last != .never && store.can(.change)) { sheet = .newContainer(recipe.name) }
                        }
                        // The recipe is the person's own and stays editable; what Docker would do with it may not be shared.
                        if let why = store.notShared([.build, .change]) { NotSharedNote(text: why) }
                    }
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets(top: 0, leading: 0, bottom: 0, trailing: 0))
                }
                if case .failed(_, let words) = recipe.last, !recipe.building {
                    // Why the last build failed stays readable until the next build (story 014).
                    Section("Last Build Failed") {
                        Text(words).font(.footnote.monospaced()).foregroundStyle(.red).textSelection(.enabled)
                    }
                }
                Section("Dockerfile") {
                    Text(recipe.dockerfile).font(.footnote.monospaced()).textSelection(.enabled).padding(.vertical, 4)
                }
                Section {
                    Button("Remove Recipe", role: .destructive) { removing = true }
                }
            }
            .cardList()
            .cardTitle(recipe.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) { Button("Edit") { sheet = .recipe(recipe.id) } } }
            .confirmationDialog("Remove “\(recipe.name)”?", isPresented: $removing, titleVisibility: .visible) {
                Button("Remove Recipe", role: .destructive) { store.recipes.remove(at: i); store.selection = nil }
            } message: { Text("The images it built stay.") }
            .onAppear { if ProcessInfo.processInfo.arguments.contains("-remove") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { removing = true } } }
        }
    }
}

/// A recipe's build output, as a container's logs: a page of fixed-width text, newest in view (story 014).
struct BuildOutputView: View {
    @Environment(Store.self) private var store
    let recipeID: Int
    var body: some View {
        if let recipe = store.recipes.first(where: { $0.id == recipeID }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    if recipe.building {
                        HStack(spacing: 6) { ProgressView().controlSize(.small); Text("Building…") }.font(.footnote).foregroundStyle(.secondary)
                    }
                    Text(recipe.output.joined(separator: "\n")).font(.system(size: 12, design: .monospaced))
                        .textSelection(.enabled).frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(.horizontal, 16).padding(.vertical, 12)
            }
            .defaultScrollAnchor(.bottom, for: .initialOffset)
            .defaultScrollAnchor(.bottom, for: .sizeChanges)
            .scrollBounceBehavior(.basedOnSize)
            .navigationTitle("Build Output")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

/// A recipe's name and Dockerfile (story 014). Cancel with changes asks first; Save stays unavailable while blank.
struct RecipeFormView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let original: Recipe?
    @State private var name: String
    @State private var dockerfile: String
    @State private var confirmingDiscard = false

    init(original: Recipe?) {
        self.original = original
        let args = ProcessInfo.processInfo.arguments
        let invalid = args.contains("-invalid") || args.contains("-duplicate-name")
        // -invalid: not an image name; -duplicate-name: another recipe's (story 014).
        _name = State(initialValue: args.contains("-invalid") ? "Notes:Dev" : args.contains("-duplicate-name") ? "neocloud/notes:dev" : original?.name ?? "")
        let discard = ProcessInfo.processInfo.arguments.contains("-discard")
        _dockerfile = State(initialValue: (original?.dockerfile ?? (invalid ? "FROM node:22-alpine\n" : "")) + (discard ? "\nUSER node" : ""))
    }

    var body: some View {
        let duplicate = store.recipes.contains { $0.name == name && $0.id != original?.id }
        let problem = !name.isEmpty && !Rules.validReference(name) ? "“\(name)” isn’t an image name: lowercase letters, digits, “.”, “_”, “-” and “/”, then an optional “:tag”."
            : duplicate ? "Another recipe already builds “\(name)”." : nil
        let changed = name != (original?.name ?? "") || dockerfile != (original?.dockerfile ?? "")
        NavigationStack {
            Form {
                Section {
                    TextField("my-app:latest", text: $name).foregroundStyle(problem == nil ? Color.primary : .red).accessibilityLabel("Image name")
                } header: { Text("Image Name") } footer: { if let problem { Text(problem).foregroundStyle(.red) } }
                Section("Dockerfile") {
                    TextEditor(text: $dockerfile).font(.footnote.monospaced()).frame(minHeight: 220).accessibilityLabel("Dockerfile")
                }
            }
            .textInputAutocapitalization(.never).autocorrectionDisabled()
            .navigationTitle(original == nil ? "New Recipe" : "Edit Recipe")
            .navigationBarTitleDisplayMode(.inline)
            .interactiveDismissDisabled(changed)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { if changed { confirmingDiscard = true } else { dismiss() } } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(original == nil ? "Add" : "Save") {
                        if let original, let i = store.recipes.firstIndex(where: { $0.id == original.id }) {
                            store.recipes[i].name = name; store.recipes[i].dockerfile = dockerfile
                        } else {
                            let id = (store.recipes.map(\.id).max() ?? 0) + 1
                            store.recipes.append(Recipe(id: id, name: name, dockerfile: dockerfile)); store.selection = .recipe(id)
                        }
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .disabled(name.isEmpty || dockerfile.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || problem != nil || !changed)
                }
            }
            .onAppear {
                if ProcessInfo.processInfo.arguments.contains("-discard") {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { confirmingDiscard = true }
                }
            }
            .confirmationDialog("", isPresented: $confirmingDiscard) {
                Button("Discard Changes", role: .destructive) { dismiss() }
                Button("Keep Editing", role: .cancel) {}
            } message: { Text("Are you sure you want to discard your changes?") }
        }
    }
}
