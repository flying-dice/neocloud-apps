// The DNS page, as a page of iOS 18 Settings: the server's switch with its status in words, a problem group that says
// why when it is wanted on but not answering, the places (Names, Log), then the settings, each with its value.
// Every row is one the shell already has (nc-row with a tile, a subtitle, a value, a switch or as an action): the
// status dot and a problem group of its own are proposals awaiting the product owner (decision 006), not built here.
import SwiftUI

struct ServerView: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    /// The iPad's places column (its own column reports a compact width, so the root says).
    let wide: Bool

    var body: some View {
        // A list of places and settings: white rows in rounded groups on the grey ground (STYLE-GUIDE rule 10), on
        // iPhone and in the iPad's places column alike.
        List(selection: selection) {
            Section {
                Toggle(isOn: Binding(get: { store.state.wantedOn }, set: { store.setOn($0) })) {
                    HStack(spacing: 12) {
                        Tile(symbol: "server.rack", color: .green)
                        VStack(alignment: .leading, spacing: 2) {
                            Text("DNS Server")
                            Text(store.state.sentence(port: store.settings.port))
                                .font(.subheadline).foregroundStyle(.secondary)
                        }
                    }
                }
                .disabled(store.state.switchDisabled)
                .accessibilityValue(store.state.sentence(port: store.settings.port))
            } footer: {
                if store.state == .unavailable {
                    Text("This host can’t run the DNS server. Your names and settings are kept here, ready for a host that can.")
                }
            }
            if let problem = store.problem {
                Section {
                    ProblemRow(problem: problem)
                    if problem.choosesDocker {
                        Button("Choose Docker") { go(.page(.docker)) }
                    } else {
                        Button("Retry") { store.retry() }
                    }
                } footer: {
                    if let note = problem.note { Text(note) }
                }
            }
            Section {
                place("Names", symbol: "globe", color: .teal, value: store.loadFailed ? nil : "\(store.nameCount)", route: .names)
                place("Log", symbol: "doc.text", color: .gray, value: nil, route: .page(.log))
            }
            Section {
                place("Port", symbol: "number", color: .blue, value: "\(store.settings.port)", route: .page(.port))
                place("Upstream Servers", symbol: "link", color: .indigo,
                      value: store.settings.upstreams.isEmpty ? "None" : "\(store.settings.upstreams.count)", route: .page(.upstream))
                Toggle(isOn: Binding(get: { store.settings.logEveryQuestion }, set: { store.setLogEveryQuestion($0) })) {
                    HStack(spacing: 12) {
                        Tile(symbol: "text.alignleft", color: .orange)
                        Text("Log Every Question")
                    }
                }
                // Where no server can run there is no Docker to choose; the choice is kept for a host that can.
                if store.state != .unavailable {
                    place("Docker", symbol: "shippingbox", color: .blue, value: store.dockerTitle, route: .page(.docker))
                }
            } header: {
                Text("Settings")
            } footer: {
                Text(store.state == .unavailable
                     ? "Kept for when this host can run the server."
                     : "Changing a setting while the server is on makes it again with the new settings.")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("DNS")
        .navigationBarTitleDisplayMode(.inline)
    }

    /// The list's selection drives navigation: on iPhone it pushes, on iPad it fills the next column. On iPad the open
    /// place is highlighted, as Settings highlights the open page and Notes the open folder.
    private var selection: Binding<Navigation.Route?> {
        Binding(get: {
            guard wide else { return nil }
            switch nav.open {
            case .page(let page): return .page(page)
            default: return .names
            }
        }, set: { route in if let route { go(route) } })
    }

    private func go(_ route: Navigation.Route) {
        switch route {
        case .names: nav.showNames()
        case .page(let page): nav.open(.page(page))
        case .name(let id): nav.choose(id)
        }
    }

    private func place(_ title: String, symbol: String, color: Color, value: String?, route: Navigation.Route) -> some View {
        // Drawn by hand, not as a NavigationLink, so the same row pushes on iPhone and fills a column on iPad.
        HStack(spacing: 12) {
            Tile(symbol: symbol, color: color)
            Text(title)
            Spacer()
            if let value { Text(value).foregroundStyle(.secondary).lineLimit(1) }
            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
        }
        .tag(route)
    }
}

/// The server's problem as a row the shell already has: an orange tile with the warning symbol, the title, and the
/// reason as its subtitle (nc-row symbol tile subtitle). With `chevron`, it opens the DNS page (at the top of Names).
struct ProblemRow: View {
    let problem: Problem
    var chevron = false
    var body: some View {
        HStack(spacing: 12) {
            Tile(symbol: "exclamationmark.triangle.fill", color: .orange)
            VStack(alignment: .leading, spacing: 2) {
                Text(problem.title)
                Text(problem.reason).font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer(minLength: 8)
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
    }
}
