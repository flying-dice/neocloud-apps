// The DNS page, as a page of iOS 18 Settings: the server's switch with its status in words, a warning that says why
// when it is wanted on but not answering, the places (Names, Log), then the settings, each with its value.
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
                            StatusLine()
                        }
                    }
                }
                .disabled(store.state.busy || store.state == .dockerUnreachable)
            }
            if let warning {
                Section {
                    VStack(alignment: .leading, spacing: 4) {
                        Label {
                            Text(warning.title).fontWeight(.semibold)
                        } icon: {
                            Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange)
                        }
                        Text(warning.reason).font(.subheadline).foregroundStyle(.secondary)
                    }
                    .padding(.vertical, 2)
                    if store.state == .dockerUnreachable {
                        Button("Choose Docker") { go(.page(.docker)) }
                    } else {
                        Button("Retry") { store.retry() }
                    }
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
                place("Docker", symbol: "shippingbox", color: .blue, value: store.dockerTitle, route: .page(.docker))
            } header: {
                Text("Settings")
            } footer: {
                Text("Changing a setting while the server is on makes it again with the new settings.")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("DNS")
        .navigationBarTitleDisplayMode(.inline)
    }

    /// What the server can't do, and why, when it is wanted on but not answering (story 006) or Docker can't be
    /// reached (story 010). Nothing shows while it is off or changing.
    private var warning: (title: String, reason: String)? {
        switch store.state {
        case .trouble(let trouble, let reason): (trouble.title, reason ?? trouble.fallback)
        case .dockerUnreachable: ("Docker Can’t Be Reached",
                                  "\(store.dockerTitle) didn’t answer. Your names and settings are kept; the server runs again once Docker answers.")
        default: nil
        }
    }

    /// The list's selection drives navigation: on iPhone it pushes, on iPad it fills the next column. The open page is
    /// highlighted on iPad, as the open folder is in Notes.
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
        case .names:
            nav.path = [.names]
            if case .page = nav.open { nav.open = nil }
            nav.placesShown = false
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

/// The server's status in words, with a dot of its colour; the words alone say it (story 001).
struct StatusLine: View {
    @Environment(Store.self) private var store
    var body: some View {
        HStack(spacing: 6) {
            Circle().fill(color).frame(width: 8, height: 8).accessibilityHidden(true)
            Text(store.state.sentence(port: store.settings.port))
                .font(.subheadline).foregroundStyle(.secondary)
        }
    }
    private var color: Color {
        switch store.state {
        case .answering: .green
        case .off: .gray
        case .turningOn, .turningOff, .remaking: .orange
        case .trouble, .dockerUnreachable: .red
        }
    }
}
