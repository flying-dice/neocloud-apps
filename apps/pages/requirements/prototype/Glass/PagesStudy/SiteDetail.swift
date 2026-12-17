import SwiftUI
import UIKit

struct SiteDetail: View {
    let site: Site
    @Environment(Store.self) private var store
    @Environment(\.scenePhase) private var scenePhase
    @State private var confirming: Site?

    private var linkable: Bool { !site.folderMissing && !store.isReadOnly && !store.options.remote }

    var body: some View {
        List {
            Section {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 14) { SiteTile(site: site, size: 56); heading }
                    VStack(alignment: .leading, spacing: 12) { SiteTile(site: site, size: 56); heading }
                }
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets(top: 8, leading: 4, bottom: 8, trailing: 4))
            }

            Section {
                if site.folderMissing {
                    Label { Text("No address while the folder is missing.") } icon: {
                        Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange)
                    }
                    .accessibilityIdentifier("detail.address")
                } else {
                    Text(site.address)
                        .font(.title3.monospaced().weight(.medium))
                        .strikethrough(store.isReadOnly)
                        .foregroundStyle(store.isReadOnly ? .secondary : .primary)
                        .textSelection(.enabled)
                        .accessibilityIdentifier("detail.address")
                }
                if linkable {
                    Button { store.preview = site } label: {
                        Label("Open Address", systemImage: "arrow.up.right.square")
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(Rectangle())
                    }
                    .accessibilityIdentifier("detail.openAddress")
                    Button {
                        UIPasteboard.general.string = site.address
                        store.say("Copied \(site.address)")
                    } label: {
                        Label("Copy Address", systemImage: "doc.on.doc")
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(Rectangle())
                    }
                    .accessibilityIdentifier("detail.copyAddress")
                }
            } header: { Text("Address") } footer: { Text(addressNote) }

            Section("Folder") {
                Label { Text(site.folder).font(.body.monospaced()).textSelection(.enabled) }
                    icon: { Image(systemName: "folder") }
                    .accessibilityIdentifier("detail.folder")
            }

            Section {
                Button(role: .destructive) { confirming = site } label: {
                    Label("Remove Site…", systemImage: "trash")
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(Rectangle())
                }
                .disabled(!store.canChange)
                .accessibilityIdentifier("detail.remove")
            } header: { Text("Publication") } footer: {
                Text(store.isReadOnly
                     ? "Refresh first. Pages changes nothing while the list may be out of date."
                     : "Renaming, switching a site off and hostnames need a later provider. The Alpha provider lists, publishes by port and removes.")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(site.name)
        .navigationBarTitleDisplayMode(.inline)
        .alert("Remove “\(confirming?.name ?? site.name)”?", isPresented: armed, presenting: confirming) { target in
            Button("Cancel", role: .cancel) {}
                .accessibilityIdentifier("remove.cancel")
            Button("Remove", role: .destructive) { store.remove(target) }
                .accessibilityIdentifier("remove.confirm")
        } message: { target in
            Text("Pages stops serving \(target.name). The folder \(target.folder) and its files stay as they are.")
        }
        // A confirmation never survives leaving the app, a refresh into read-only, or another site.
        .onChange(of: scenePhase) { _, p in if p != .active { confirming = nil } }
        .onChange(of: store.canChange) { _, ok in if !ok { confirming = nil } }
        .onChange(of: site.id) { confirming = nil }
        .onAppear { if store.selection != site.id { store.selection = site.id } }
    }

    private var armed: Binding<Bool> {
        Binding(get: { confirming != nil }, set: { if !$0 { confirming = nil } })
    }

    private var addressNote: String {
        if site.folderMissing { return "The folder is missing, so the node serves nothing for this site." }
        if store.isReadOnly { return "This address may be out of date. Refresh to confirm it." }
        if store.options.remote { return "This address opens on the node itself. You're viewing from another device, so it won't open here." }
        return "Opens on the node's loopback interface, where the provider publishes the site."
    }

    private var heading: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(site.name).font(.largeTitle.bold())
                .accessibilityAddTraits(.isHeader)
                .accessibilityIdentifier("detail.title")
            Label {
                Text(store.isReadOnly ? "Status unknown" : site.folderMissing ? "Not served · folder missing" : "Serving on port \(String(site.port))")
            } icon: {
                Image(systemName: store.isReadOnly ? "clock" : site.folderMissing ? "exclamationmark.triangle.fill" : "checkmark.circle.fill")
                    .foregroundStyle(store.isReadOnly || site.folderMissing ? .orange : .green)
            }
            .font(.subheadline.weight(.medium))
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("detail.heading")
    }
}

/// A simulated look at what the node serves. No request is made from this device.
struct AddressPreview: View {
    let site: Site
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("On the node: \(site.address)").font(.footnote.monospaced()).foregroundStyle(.secondary)
                    Text(site.name).font(.largeTitle.bold())
                    Text("index.html from \(site.folder)").font(.body.monospaced())
                    Text("Simulated preview. No network request was sent.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
                .padding(24)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .navigationTitle("Preview").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) {
                Button("Done") { dismiss() }.accessibilityIdentifier("preview.done")
            } }
        }
        .accessibilityIdentifier("preview.sheet")
    }
}
