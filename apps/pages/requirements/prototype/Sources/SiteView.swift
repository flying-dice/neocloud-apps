// One site, as iOS 18 Settings' page for a Wi-Fi network: its switch first, what it is reached at, its folder, and the
// red action last in its own group (Patterns/Settings app).
import SwiftUI

struct SiteView: View {
    @Environment(Store.self) private var store
    @Environment(\.expansion) private var expansion
    let siteID: Int
    var wide = false
    @Environment(\.openURL) private var openURL

    var body: some View {
        @Bindable var store = store
        if let site = store.site(siteID) {
            let state = store.state(of: site)
            List {
                Section {
                    // The switch is named by the site, for assistive technology too (story 006).
                    Toggle(isOn: Binding(get: { site.enabled }, set: { store.setEnabled(site.id, $0) })) {
                        HStack(spacing: 12) {
                            SiteTile(state: state, busy: store.changing == site.id)
                            Text(site.name).lineLimit(2)
                        }
                    }
                    .accessibilityLabel(site.name)
                    .disabled(store.inFlight)
                } footer: {
                    if store.changing == site.id {
                        Text(site.enabled ? "Turning on \(site.name)…" : "Turning off \(site.name)…")
                    } else {
                        switch state {
                        case .off: Text("The site is off. Its addresses work once it’s on.")
                        case .missing(let why): Text("\(why) \(site.name) isn’t served until its folder is back.").foregroundStyle(Color.warningText)
                        case .applying: Text("The server is being updated. The site is served once it’s running.")
                        case .served: Text("Served to everyone on your network.")
                        }
                    }
                }
                Section("Addresses") {
                    // Each address opens in the browser, over http, in one tap (story 003): Settings' blue action rows.
                    ForEach(addresses(of: site, sharedPort: store.sharedPort), id: \.self) { address in
                        Button(address) { store.opened = address; openURL(URL(string: "http://\(address)/")!) }
                    }
                }
                Section("Folder") {
                    Text(site.folder).textSelection(.enabled)
                }
                Section {
                    Button("Remove Site", role: .destructive) { store.removing = site }.disabled(store.inFlight)
                        // Asks first, from the button: an action sheet on iPhone, a popover on iPad, as iOS 18 Contacts'
                        // Delete Contact, its one line saying what happens, as Contacts' Discard Changes does. Cancel is the safe default.
                        .confirmationDialog("“\(site.name)” is no longer served. Its folder is not touched.",
                                            isPresented: Binding(get: { store.removing?.id == siteID }, set: { if !$0 { store.removing = nil } }),
                                            titleVisibility: .visible) {
                            Button("Remove Site", role: .destructive) { store.remove(siteID) }
                        }
                } footer: {
                    Text("The site is no longer served. Its folder is not touched.")
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle(site.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if wide, let toggle = expansion.toggle {
                    // As iPadOS Notes: the site fills the window, hiding the list, and back (STYLE-GUIDE rule 19).
                    ToolbarItem(placement: .topBarLeading) {
                        Button(action: toggle) {
                            Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                        }
                        .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
                    }
                }
                // iPad: Add Site outermost top right of the rightmost panel (rule 20), Edit beside it.
                ToolbarItemGroup(placement: .primaryAction) {
                    Button("Edit") { store.openEdit(site) }.disabled(store.inFlight)
                    if wide { AddSiteButton() }
                }
            }
        }
    }
}
