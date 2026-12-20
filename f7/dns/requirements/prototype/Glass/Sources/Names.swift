// DNS #4 Liquid Glass study — Names list, saved record detail and the Add sheet.
import SwiftUI

/// Exact ASCII DNS text that wraps by character with hyphenation off, so a line end never shows a hyphen
/// the name doesn't have. Never truncated. Scales with Dynamic Type.
struct ExactText: UIViewRepresentable {
    let text: String
    var style: UIFont.TextStyle = .body
    var weight: UIFont.Weight = .regular
    var mono = false
    var color: UIColor = .label

    func makeUIView(context: Context) -> UILabel {
        let l = UILabel()
        l.numberOfLines = 0
        l.adjustsFontForContentSizeCategory = true
        l.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        l.isAccessibilityElement = false   // the enclosing element speaks the record
        return l
    }

    func updateUIView(_ l: UILabel, context: Context) {
        let base = UIFont.preferredFont(forTextStyle: style, compatibleWith: UITraitCollection(preferredContentSizeCategory: context.environment.dynamicTypeSize.uiCategory))
        let font = mono ? UIFont.monospacedSystemFont(ofSize: base.pointSize, weight: weight)
                        : UIFont.systemFont(ofSize: base.pointSize, weight: weight)
        let para = NSMutableParagraphStyle()
        para.lineBreakMode = .byCharWrapping
        para.hyphenationFactor = 0
        l.attributedText = NSAttributedString(string: text, attributes: [.font: font, .foregroundColor: color, .paragraphStyle: para])
    }

    func sizeThatFits(_ proposal: ProposedViewSize, uiView: UILabel, context: Context) -> CGSize? {
        let w = proposal.width ?? 10_000
        let fit = uiView.sizeThatFits(CGSize(width: w, height: .greatestFiniteMagnitude))
        return CGSize(width: min(w, ceil(fit.width)), height: ceil(fit.height))
    }
}

extension DynamicTypeSize {
    var uiCategory: UIContentSizeCategory {
        switch self {
        case .xSmall: .extraSmall
        case .small: .small
        case .medium: .medium
        case .large: .large
        case .xLarge: .extraLarge
        case .xxLarge: .extraExtraLarge
        case .xxxLarge: .extraExtraExtraLarge
        case .accessibility1: .accessibilityMedium
        case .accessibility2: .accessibilityLarge
        case .accessibility3: .accessibilityExtraLarge
        case .accessibility4: .accessibilityExtraExtraLarge
        case .accessibility5: .accessibilityExtraExtraExtraLarge
        @unknown default: .large
        }
    }
}

// MARK: Names

struct NamesView: View {
    @Environment(DnsStore.self) private var store
    @Environment(\.layout) private var layout

    /// `-addPlacement top|bottom` overrides the frame rule for side-by-side comparison.
    private var addAtBottom: Bool {
        switch store.options.addPlacement {
        case "top": false
        case "bottom": true
        default: layout.addAtBottom
        }
    }

    var body: some View {
        @Bindable var store = store
        let rows = store.visible
        let wide = layout.isWide
        List {
            if !store.records.isEmpty && !rows.isEmpty {
                SwiftUI.Section {
                    ForEach(rows) { r in
                        let selected = wide && store.selection == r.id   // row background and trait below
                        Button { store.open(r.id) } label: {
                            RecordRow(record: r, siblings: store.siblings(of: r).count, tile: wide)
                        }
                        .buttonStyle(.plain)
                        .listRowBackground(selected ? Color.accentColor.opacity(0.16) : nil)
                        .accessibilityAddTraits(selected ? .isSelected : [])
                        .accessibilityIdentifier("names.row.\(r.id)")
                    }
                } header: {
                    countHeader(rows)
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay { emptyState(rows) }
        .navigationTitle("Names")
        .toolbarTitleDisplayMode(.large)
        .modifier(SystemSearch(enabled: !framedBar, drawer: !addAtBottom, focused: $searchFocused))
        .refreshable { await store.refresh() }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) { RefreshButton() }
            if addAtBottom && !framedBar {
                DefaultToolbarItem(kind: .search, placement: .bottomBar)
                ToolbarSpacer(.fixed, placement: .bottomBar)
                ToolbarItem(placement: .bottomBar) { addButton }
            } else if !addAtBottom {
                ToolbarItem(placement: .primaryAction) { addButton }
            }
        }
        .sheet(isPresented: $store.isAdding) { AddSheet() }
        .noticeInset()
        .safeAreaInset(edge: .bottom, spacing: 0) { if framedBar { framedSearchBar } }
        .accessibilityIdentifier("names.list")
    }

    /// `-width` previews inside a larger window draw Search and Add themselves, flat inside one glass surface,
    /// because the system places a regular-width window's search at the top.
    private var framedBar: Bool { store.options.width > 0 && addAtBottom }

    private var framedSearchBar: some View {
        @Bindable var store = store
        return HStack(spacing: 4) {
            Image(systemName: "magnifyingglass").foregroundStyle(.secondary).accessibilityHidden(true)
            TextField("Name or address", text: $store.search)
                .textInputAutocapitalization(.never).autocorrectionDisabled()
                .submitLabel(.search)
                .focused($searchFocused)
                .onSubmit { searchFocused = false }
                .frame(minHeight: 44)
                .accessibilityIdentifier("names.search")
            if !store.search.isEmpty {
                Button { store.search = "" } label: {
                    Image(systemName: "xmark.circle.fill").foregroundStyle(.secondary).frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .buttonStyle(.plain).accessibilityLabel("Clear search")
            }
            Button { store.beginAdd() } label: {
                Image(systemName: "plus").font(.title3.weight(.semibold)).frame(width: 44, height: 44).contentShape(Rectangle())
            }
            .buttonStyle(.plain).foregroundStyle(.tint)
            .accessibilityLabel("Add Name")
            .accessibilityIdentifier("names.add")
        }
        .padding(.leading, 14).padding(.trailing, 4)
        .glassEffect(.regular, in: .capsule)
        .padding(.horizontal, 12).padding(.bottom, 8)
    }
    @FocusState private var searchFocused: Bool

    /// Both counts, always. While filtering, shown and total for each.
    private func countHeader(_ rows: [DnsRecord]) -> some View {
        let total = DnsRules.countText(store.records)
        let text = store.search.isEmpty ? total : "\(DnsRules.countText(rows)) of \(total)"
        return Text(text).monospacedDigit().textCase(nil)
            .accessibilityLabel(store.search.isEmpty ? total : "Showing \(DnsRules.countText(rows)) of \(total)")
            .accessibilityIdentifier("names.count")
    }

    private var addButton: some View {
        Button { store.beginAdd() } label: { Label("Add Name", systemImage: "plus") }
            .keyboardShortcut("n", modifiers: .command)
            .accessibilityIdentifier("names.add")
    }

    @ViewBuilder private func emptyState(_ rows: [DnsRecord]) -> some View {
        if store.records.isEmpty {
            ContentUnavailableView("No Saved Names", systemImage: "globe",
                                   description: Text("Give a machine on your network a name, like nas.home, with Add Name."))
                .accessibilityIdentifier("names.empty")
        } else if rows.isEmpty {
            VStack(spacing: 8) {
                ContentUnavailableView.search(text: store.search)
                Text(DnsRules.countText(store.records) + " saved").font(.footnote).foregroundStyle(.secondary)
                    .accessibilityIdentifier("names.count")
            }
            .accessibilityIdentifier("names.noResults")
        }
    }
}

/// System search. A drawer under the large title in wider panes, the bottom toolbar on phones.
/// Return keeps the filter and lowers the keyboard.
struct SystemSearch: ViewModifier {
    @Environment(DnsStore.self) private var store
    let enabled: Bool
    let drawer: Bool
    var focused: FocusState<Bool>.Binding
    func body(content: Content) -> some View {
        @Bindable var store = store
        if enabled {
            content
                .searchable(text: $store.search,
                            placement: drawer ? .navigationBarDrawer(displayMode: .always) : .automatic,
                            prompt: "Name or address")
                .searchFocused(focused)
                .onSubmit(of: .search) { focused.wrappedValue = false }
        } else { content }
    }
}

/// Refresh is a plain bar button with a stable id, reachable from the list and, on the stack, the detail.
struct RefreshButton: View {
    @Environment(DnsStore.self) private var store
    var body: some View {
        Button { Task { await store.refresh() } } label: {
            if store.refreshing { ProgressView() } else { Label("Refresh", systemImage: "arrow.clockwise") }
        }
        .disabled(store.refreshing)
        .accessibilityLabel(store.refreshing ? "Refreshing" : "Refresh")
        .accessibilityIdentifier("names.refresh")
    }
}

struct Tile: View {
    let wildcard: Bool
    var size: CGFloat = 30
    var body: some View {
        Image(systemName: wildcard ? "globe" : "point.3.connected.trianglepath.dotted")
            .font(.system(size: size * 0.5, weight: .medium))
            .foregroundStyle(Color.accentColor)
            .frame(width: size, height: size)
            .background(Color.accentColor.opacity(0.14), in: .rect(cornerRadius: size * 0.27))
            .accessibilityHidden(true)
    }
}

/// Name on the first line, the exact address on the second, the literal wildcard on a third.
struct RecordRow: View {
    let record: DnsRecord
    let siblings: Int
    var tile = false
    @Environment(DnsStore.self) private var store
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            if tile && !type.isAccessibilitySize { Tile(wildcard: record.subdomains).padding(.top, 2) }
            VStack(alignment: .leading, spacing: 2) {
                ExactText(text: record.name, weight: .semibold)
                ExactText(text: record.address, style: .callout, mono: true, color: .label.withAlphaComponent(0.85))
                if record.subdomains {
                    ExactText(text: "Also *." + record.name, style: .footnote, color: .secondaryLabel)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if store.isPending(record.id) { ProgressView().accessibilityHidden(true) }
            else if !tile { Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary) }
        }
        .padding(.vertical, 4)
        .frame(minHeight: 44)
        .contentShape(.rect)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(record.spoken + (store.isPending(record.id) ? ", deleting" : ""))
        .accessibilityHint(siblings > 0 ? "\(record.name) has \(siblings + 1) saved addresses" : "")
        .accessibilityAddTraits(.isButton)
    }
}

// MARK: Detail — the saved relationship first, each fact once.

struct RecordDetail: View {
    @Environment(DnsStore.self) private var store
    @Environment(\.layout) private var layout
    let id: DnsRecord.ID
    @State private var confirming: DnsRecord?

    var body: some View {
        if let r = store.records.first(where: { $0.id == id }) {
            content(r)
        } else {
            NoSelection(text: "This address is no longer saved.", symbol: "globe")
        }
    }

    private func content(_ r: DnsRecord) -> some View {
        let pending = store.isPending(r.id)
        let others = store.siblings(of: r)
        return List {
            SwiftUI.Section {
                VStack(alignment: .leading, spacing: 10) {
                    HStack(spacing: 10) {
                        Tile(wildcard: r.subdomains, size: 36)
                        Text(r.isIPv6 ? "Saved IPv6 address" : "Saved IPv4 address")
                            .font(.subheadline).foregroundStyle(.secondary)
                    }
                    ExactText(text: r.name, style: .title2, weight: .bold)
                        .accessibilityIdentifier("detail.name")
                    HStack(alignment: .firstTextBaseline, spacing: 8) {
                        Image(systemName: "arrow.right").foregroundStyle(.secondary).accessibilityHidden(true)
                        ExactText(text: r.address, style: .title3, mono: true)
                            .accessibilityIdentifier("detail.address")
                    }
                }
                .padding(.vertical, 6)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(r.spoken)
                .accessibilityAddTraits(.isHeader)
            } footer: { ServiceLine(compact: true) }

            if r.subdomains {
                SwiftUI.Section("Also saved for") {
                    ExactText(text: "*." + r.name, mono: true)
                        .accessibilityLabel("Every name under \(r.name)")
                        .accessibilityIdentifier("detail.answer.*.\(r.name)")
                }
            }
            if !others.isEmpty {
                SwiftUI.Section("Other saved addresses") {
                    ForEach(others) { o in
                        Button { store.open(o.id) } label: {
                            HStack {
                                ExactText(text: o.address, mono: true)
                                Spacer(minLength: 8)
                                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                            }
                            .frame(minHeight: 44).contentShape(.rect)
                        }
                        .foregroundStyle(.primary)
                        .accessibilityLabel(o.spoken)
                        .accessibilityIdentifier("detail.sibling.\(o.id)")
                    }
                }
            }
            SwiftUI.Section {
                Button(role: .destructive) { requestDelete(r) } label: {
                    HStack(spacing: 8) {
                        if pending { ProgressView() } else { Image(systemName: "trash") }
                        // One saved address deletes the name (card wording). With several, only this address goes.
                        Text(pending ? "Deleting…" : (others.isEmpty ? "Delete Name" : "Delete This Address"))
                    }
                    .frame(maxWidth: .infinity, minHeight: 44).contentShape(.rect)
                }
                .disabled(pending || !store.canDelete)
                .accessibilityLabel("Delete \(r.name) at \(r.address)")
                .accessibilityIdentifier("detail.delete")
            } footer: {
                Text(store.canDelete || pending ? (others.isEmpty ? "To change the address, delete the name and add it again."
                                                  : "Other addresses stay saved. To change an address, delete it and add the new one.")
                     : "Available after Undo closes.")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(r.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .principal) { Text("") .accessibilityHidden(true) }   // the name shows once, in the content
            if !layout.isWide { ToolbarItem(placement: .topBarTrailing) { RefreshButton() } }
            ToolbarItem(placement: .primaryAction) {
                Button { UIPasteboard.general.string = r.address } label: { Label("Copy Address", systemImage: "doc.on.doc") }
                    .accessibilityIdentifier("detail.copy")
            }
        }
        // Comparison mode only. An alert keeps Cancel explicit (a dialog can hide it on iOS 27).
        .alert(confirming.map { "Delete \($0.name) at \($0.address)?" } ?? "",
               isPresented: Binding(get: { confirming != nil }, set: { if !$0 { confirming = nil } }),
               presenting: confirming) { target in
            Button("Delete \(target.address)", role: .destructive) { confirmDelete(target) }
                .accessibilityIdentifier("delete.confirm")
            Button("Cancel", role: .cancel) {}.accessibilityIdentifier("delete.cancel")
        } message: { t in Text("Other addresses for \(t.name) stay saved.") }
        // A prompt never outlives its target: it closes when the record vanishes, the selection moves or the view leaves.
        .onChange(of: store.selection) { if confirming != nil && store.selection != confirming?.id { confirming = nil } }
        .onChange(of: store.revision) { if let c = confirming, !store.records.contains(c) { confirming = nil } }
        .onDisappear { confirming = nil }
        .noticeInset()
    }

    /// Default (decision 009) deletes at once and offers Undo. `-deleteMode confirm` is the comparison prompt.
    private func requestDelete(_ r: DnsRecord) {
        if store.options.deleteMode == "confirm" { confirming = r }
        else { let id = r.id; Task { await store.delete(id) } }
    }

    private func confirmDelete(_ t: DnsRecord) {
        confirming = nil
        guard store.selection == t.id, store.records.contains(t) else { return }
        let id = t.id
        Task { await store.delete(id) }
    }
}

// MARK: Add sheet

struct AddSheet: View {
    @Environment(DnsStore.self) private var store
    @FocusState private var focus: AddField?
    @State private var touched: Set<AddField> = []
    @State private var askDiscard = false

    var body: some View {
        @Bindable var store = store
        let d = store.addDraft
        NavigationStack {
            Form {
                SwiftUI.Section {
                    TextField("Name", text: guarded(\.name), prompt: Text("nas.home"))
                        .textInputAutocapitalization(.never).autocorrectionDisabled().keyboardType(.URL)
                        .submitLabel(.next)
                        .focused($focus, equals: .name)
                        .onSubmit { touched.insert(.name); focus = .address }
                        .accessibilityLabel("Name")
                        .accessibilityHint(shown(.name, d.nameIssue) ?? "")
                        .accessibilityIdentifier("add.name")
                    TextField("Address", text: guarded(\.address), prompt: Text("192.168.1.20 or fd00::20"))
                        .textInputAutocapitalization(.never).autocorrectionDisabled().keyboardType(.numbersAndPunctuation)
                        .font(.body.monospaced()).submitLabel(.done)
                        .focused($focus, equals: .address)
                        .onSubmit { touched.insert(.address); submit() }
                        .accessibilityLabel("Address")
                        .accessibilityHint(shown(.address, d.addressIssue) ?? "")
                        .accessibilityIdentifier("add.address")
                } footer: { footer(d) }
                SwiftUI.Section {
                    Toggle("Every name under it", isOn: $store.addDraft.subdomains)
                        .disabled(store.addPending)
                        .accessibilityIdentifier("add.wildcard")
                } footer: {
                    let n = DnsRules.canonicalName(d.name)
                    Text(verbatim: "Also saves *." + (n.isEmpty ? "nas.home" : n) + ".")
                }
            }
            .navigationTitle("New Name")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel", role: .cancel) { cancel() }
                        .disabled(store.addPending)
                        .accessibilityIdentifier("add.cancel")
                        .alert("Discard this name?", isPresented: $askDiscard) {   // an alert keeps Keep Editing visible
                            Button("Discard Changes", role: .destructive) { store.discardAdd() }
                                .accessibilityIdentifier("discard.confirm")
                            Button("Keep Editing", role: .cancel) {}.accessibilityIdentifier("discard.keep")
                        }
                }
                ToolbarItem(placement: .confirmationAction) {
                    if store.addPending { ProgressView().accessibilityLabel("Saving").accessibilityIdentifier("add.pending") }
                    else {
                        Button("Add") { submit() }.disabled(!d.canSubmit)
                            .accessibilityIdentifier("add.submit")
                    }
                }
            }
        }
        .interactiveDismissDisabled(!d.isEmpty || store.addPending)
        // Editing either field clears a duplicate refusal (the pair is what was refused).
        .onChange(of: store.addDraft.name) { store.editDraft(.name) }
        .onChange(of: store.addDraft.address) { store.editDraft(.address) }
        .onChange(of: focus) { old, _ in if let old { touched.insert(old) } }
        .onAppear {
            focus = .name
            if store.consumeLaunchSubmit() { touched = [.name, .address]; submit() }
            if store.consumeLaunchDiscard() && !d.isEmpty { askDiscard = true }
        }
    }

    /// While Add is saving, the fields keep keyboard focus but ignore input, so the request and the
    /// draft can't diverge. The store also captures the whole draft at submit.
    private func guarded(_ kp: WritableKeyPath<AddDraft, String>) -> Binding<String> {
        Binding(get: { store.addDraft[keyPath: kp] },
                set: { if !store.addPending { store.addDraft[keyPath: kp] = $0 } })
    }

    /// Errors show once the field is left (or on submit). A refusal shows at once.
    private func shown(_ f: AddField, _ issue: String?) -> String? {
        guard let issue else { return nil }
        return touched.contains(f) || store.addDraft.refusal?.field == f ? issue : nil
    }

    @ViewBuilder private func footer(_ d: AddDraft) -> some View {
        if let e = shown(.name, d.nameIssue) ?? shown(.address, d.addressIssue) {
            Label(e, systemImage: "exclamationmark.circle.fill").foregroundStyle(.red)
                .accessibilityIdentifier("add.error")
        } else {
            Text("One address per row. Add the name again for another address.")
        }
    }

    private func cancel() {
        if store.addPending { return }
        if store.addDraft.isEmpty { store.discardAdd() } else { askDiscard = true }
    }

    /// Fields stay enabled while saving (disabling them drops keyboard focus). Add is guarded in the store.
    private func submit() {
        touched = [.name, .address]
        guard store.addDraft.canSubmit else { return }
        Task {
            let ok = await store.submitAdd()
            if !ok, let f = store.addDraft.refusal?.field {
                focus = f
                UIAccessibility.post(notification: .announcement, argument: store.addDraft.refusal?.message ?? "")
            }
        }
    }
}
