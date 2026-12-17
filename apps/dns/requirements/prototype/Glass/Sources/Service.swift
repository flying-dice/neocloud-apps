// DNS #4 Liquid Glass study — Overview, Log and Settings (independent drafts, decision 008).
import SwiftUI

struct OverviewView: View {
    @Environment(DnsStore.self) private var store
    var body: some View {
        List {
            SwiftUI.Section {
                ServiceLine().frame(minHeight: 44)
            } header: { Text("Service") } footer: {
                Text("This host can’t run or ask the DNS server. Saved names and settings stay editable.")
            }
            SwiftUI.Section("Saved") {
                LabeledContent("Names", value: DnsRules.countText(store.records)).monospacedDigit()
                    .accessibilityIdentifier("overview.names")
                LabeledContent("Port", value: store.port.saved).accessibilityIdentifier("overview.port")
                LabeledContent("Upstream servers") {
                    Text(store.upstream.saved).font(.body.monospaced()).multilineTextAlignment(.trailing)
                }.accessibilityIdentifier("overview.upstream")
                LabeledContent("Logging preference", value: store.logQueries ? "On" : "Off")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Overview")
        .noticeInset()
        .accessibilityIdentifier("overview")
    }
}

struct LogView: View {
    var body: some View {
        ContentUnavailableView {
            Label("Log Unavailable", systemImage: "nosign")
        } description: {
            Text("This host can’t run the DNS server, so there are no questions to show. Saved names are unaffected.")
        }
        .navigationTitle("Log")
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .noticeInset()
        .accessibilityIdentifier("log.unavailable")
    }
}

struct SettingsList: View {
    @Environment(DnsStore.self) private var store
    @Environment(\.layout) private var layout
    var body: some View {
        List {
            SwiftUI.Section {
                row(.port, "Port", store.port)
                row(.upstream, "Upstream servers", store.upstream)
                Toggle("Log every question when running", isOn: Binding(get: { store.logQueries }, set: { store.setLogging($0) }))
                    .frame(minHeight: 44)
                    .accessibilityIdentifier("settings.logging")
            } header: { Text("Server") } footer: {
                Text("Saved preferences. Each saves on its own and the logging preference saves at once. They apply when the service runs.")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Settings")
        .noticeInset()
        .accessibilityIdentifier("settings.list")
    }

    private func row(_ k: SettingKey, _ title: String, _ d: SettingDraft) -> some View {
        let selected = layout.isWide && store.setting == k
        return Button { store.open(k) } label: {
            HStack {
                Text(title).foregroundStyle(.primary)
                Spacer()
                if d.isDirty {
                    Label("Unsaved", systemImage: "pencil.circle.fill").labelStyle(.titleAndIcon)
                        .font(.footnote.weight(.semibold)).foregroundStyle(.orange)
                } else {
                    Text(d.saved.isEmpty ? "None" : d.saved).foregroundStyle(.secondary).font(.body.monospaced())
                        .multilineTextAlignment(.trailing).fixedSize(horizontal: false, vertical: true)
                }
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
            .frame(minHeight: 44).contentShape(.rect)
        }
        .listRowBackground(selected ? Color.accentColor.opacity(0.16) : nil)
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityValue(d.isDirty ? "Unsaved change" : d.saved)
        .accessibilityIdentifier("settings.\(k.rawValue)")
    }
}

struct SettingEditor: View {
    @Environment(DnsStore.self) private var store
    let key: SettingKey
    @FocusState private var focused: Bool

    var body: some View {
        @Bindable var store = store
        let isPort = key == .port
        let d = isPort ? store.port : store.upstream
        let issue = isPort ? store.portIssue : store.upstreamIssue
        let saving = isPort ? store.savingPort : store.savingUpstream
        Form {
            SwiftUI.Section {
                if isPort {
                    TextField("Port", text: $store.port.text, prompt: Text("53"))
                        .keyboardType(.numberPad).font(.body.monospacedDigit())
                        .focused($focused)
                        .accessibilityIdentifier("settings.port.field")
                } else {
                    TextField("Upstream servers", text: $store.upstream.text, prompt: Text("1.1.1.1, 9.9.9.9"), axis: .vertical)
                        .textInputAutocapitalization(.never).autocorrectionDisabled().keyboardType(.numbersAndPunctuation)
                        .font(.body.monospaced()).lineLimit(2...6)
                        .focused($focused)
                        .accessibilityIdentifier("settings.upstream.field")
                }
            } header: { Text(isPort ? "Port" : "Upstream servers") } footer: {
                if d.isDirty, let issue {
                    Label(issue, systemImage: "exclamationmark.circle.fill").foregroundStyle(.red)
                        .accessibilityIdentifier("settings.\(key.rawValue).error")
                } else {
                    Text(isPort ? "The port the server listens on, 1 to 65535. Saved: \(d.saved)."
                                : "Up to 8 IPv4 or IPv6 addresses, separated by commas or spaces. Leave empty to answer only your saved names. Saved: \(d.saved.isEmpty ? "none" : d.saved).")
                }
            }
            if !isPort && d.isDirty && issue == nil {
                let list = DnsRules.upstreamList(d.text)
                SwiftUI.Section("Saved as") {
                    if list.isEmpty { Text("None. Only saved names are answered.").foregroundStyle(.secondary) }
                    ForEach(list, id: \.self) { Text($0).font(.body.monospaced()) }
                }
            }
            if d.isDirty {
                SwiftUI.Section {
                    Button("Revert to \(d.saved.isEmpty ? "none" : d.saved)") {
                        if isPort { store.port.revert() } else { store.upstream.revert() }
                    }
                    .disabled(saving)
                    .accessibilityIdentifier("settings.\(key.rawValue).revert")
                }
            }
        }
        .noticeInset()
        .navigationTitle(isPort ? "Port" : "Upstream Servers")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                if saving { ProgressView().accessibilityLabel("Saving") }
                else {
                    Button("Save") { Task { if isPort { await store.savePort() } else { await store.saveUpstream() } } }
                        .disabled(!d.isDirty || issue != nil)
                        .accessibilityIdentifier("settings.\(key.rawValue).save")
                }
            }
        }
    }
}
