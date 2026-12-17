import SwiftUI

struct DetailPane: View {
    @EnvironmentObject var store: Store
    let compact: Bool

    var body: some View {
        Group {
            if let name = store.removedName {
                ContentUnavailableView {
                    Label("\(name) Was Removed", systemImage: "minus.circle")
                } description: {
                    Text("The service manager no longer reports this service. A service registered later under the same name is a different service.")
                }
                .accessibilityIdentifier("detail.removed")
            } else if let s = store.selected {
                form(s)
            } else {
                ContentUnavailableView("No Service Selected", systemImage: "sidebar.right",
                                       description: Text("Choose a service to read what the service manager reports."))
                    .accessibilityIdentifier("detail.none")
            }
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Service")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if compact { ToolbarItem(placement: .topBarTrailing) { RefreshButton(id: "detail.refresh") } }
        }
    }

    private func form(_ s: Service) -> some View {
        List {
            if store.staleReason != nil {
                Section { StaleNotice().listRowInsets(EdgeInsets()).listRowBackground(Color.clear) }
            }
            Section {
                HStack(alignment: .top, spacing: 12) {
                    Image(systemName: s.symbol).font(.title3).foregroundStyle(Color(uiColor: .label))
                        .frame(width: 44, height: 44)
                        .background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 11))
                        .accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(s.name).font(.title3.weight(.semibold)).accessibilityIdentifier("detail.title")
                            .accessibilityAddTraits(.isHeader)
                        StateBadge(state: s.state).accessibilityIdentifier("detail.state")
                        Text(s.reason).font(.subheadline)
                            .foregroundStyle(s.state.alerting ? s.state.ink : Ink.meta)
                            .accessibilityIdentifier("detail.reason")
                    }
                }
                .padding(.vertical, 4)
            } footer: {
                if let t = store.lastRead {
                    Text("Read at \(t.formatted(date: .omitted, time: .standard))").accessibilityIdentifier("detail.lastRead")
                }
            }
            if !s.readable {
                Section {
                    Text("The service manager could not read this unit, so its settings and definition are unavailable. Other services are unaffected.")
                        .font(.subheadline).accessibilityIdentifier("detail.unreadable")
                }
            } else if !store.detailCurrent {
                Section {
                    HStack(spacing: 10) { ProgressView(); Text("Reading this service…").foregroundStyle(Ink.meta) }
                        .frame(minHeight: 44)
                        .accessibilityIdentifier("detail.reading")
                }
            } else {
                Section("Settings") {
                    row("Start Automatically", s.auto.map { $0 ? "Yes" : "No" })
                    row("Restart Policy", nil)
                    row("Description", s.summary)
                }
                Section {
                    ForEach(["Program", "Arguments", "Working Directory", "Environment", "Runs As", "Defined In"], id: \.self) {
                        row($0, nil)
                    }
                } header: { Text("Definition") } footer: {
                    Text("Read only. Not Available means the service manager did not report the value.")
                }
            }
        }
        .accessibilityIdentifier("detail.form")
    }

    private func row(_ label: String, _ value: String?) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack(alignment: .firstTextBaseline) {
                Text(label)
                Spacer(minLength: 16)
                valueText(value).multilineTextAlignment(.trailing)
            }
            VStack(alignment: .leading, spacing: 4) { Text(label); valueText(value) }
        }
        .frame(minHeight: 44)
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("detail.field.\(label)")
    }

    private func valueText(_ v: String?) -> some View {
        Text(v ?? "Not Available").font(.callout)
            .foregroundStyle(v == nil ? Ink.meta : Color(uiColor: .label))
    }
}
