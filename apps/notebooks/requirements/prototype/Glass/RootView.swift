import SwiftUI

/// One HStack: Library and Notes are conditional siblings; NoteDetail is
/// always the last child, so its identity (editor, focus, selection,
/// scroll) survives rotation and width changes.
struct RootView: View {
    @Environment(Store.self) private var store

    var body: some View {
        if store.load == .loaded {
            GeometryReader { g in columns(g.size.width) }
                .overlay(alignment: .top) { Toast().allowsHitTesting(false) }
        } else {
            LoadStateView()
        }
    }

    @ViewBuilder
    private func columns(_ w: CGFloat) -> some View {
        let wide = w >= 900, compact = w < 700, medium = !wide && !compact
        let libW = (w * 204 / 1032).rounded()
        let listW = compact ? w : wide ? (w * 266 / 1032).rounded() : max(265, (w * 0.32).rounded())
        let showDetail = !compact || store.pane == .note
        HStack(spacing: 0) {
            if wide || (compact && store.pane == .library) {
                LibraryView(compact: compact)
                    .frame(width: compact ? w : libW)
                    .overlay(alignment: .trailing) { Divider() }
            }
            if !compact || store.pane == .list {
                NotesList(compact: compact, medium: medium)
                    .frame(width: listW)
                    .overlay(alignment: .trailing) { Divider() }
            }
            NoteDetail(compact: compact, roomy: wide)
                .frame(maxWidth: showDetail ? .infinity : 0)
                .opacity(showDetail ? 1 : 0)
                .allowsHitTesting(showDetail)
                .accessibilityHidden(!showDetail)
                .onChange(of: showDetail, initial: true) { _, visible in store.detailVisible = visible }
        }
        // 700–899: Library opens as a sheet from the list's More menu.
        .sheet(isPresented: Binding(get: { medium && store.libraryOpen }, set: { store.libraryOpen = $0 })) {
            NavigationStack {
                LibraryView(compact: false)
                    .toolbar { Button("Done") { store.libraryOpen = false } }
            }
        }
        .onChange(of: medium) { _, _ in store.libraryOpen = false }
    }
}

struct LoadStateView: View {
    @Environment(Store.self) private var store

    var body: some View {
        if store.load == .loading {
            VStack(spacing: 16) {
                ProgressView().controlSize(.large)
                Text("Opening Studio…").font(.headline)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityElement(children: .combine)
            .accessibilityIdentifier("load.loading.\(store.attempts)")
            .safeAreaInset(edge: .top) {   // Away from where Try Again was.
                HStack {
                    Button(role: .cancel, action: store.cancelLoad) {
                        Text("Cancel").frame(minWidth: 88, minHeight: 44).contentShape(.rect)
                    }
                    .buttonStyle(.plain).foregroundStyle(Color.brand)
                    .accessibilityIdentifier("load.cancel")
                    Spacer()
                }
                .padding(.horizontal, 16)
            }
        } else {
            ContentUnavailableView {
                Label("Couldn’t open Studio", systemImage: "exclamationmark.triangle")
            } description: {
                Text("VOS did not answer. Nothing was lost.").foregroundStyle(Color.dim)
            }
            // Leave the retry point over the clear centre of the reader toolbar.
            // A repeated tap after recovery must not follow a link or tick a task.
            .safeAreaInset(edge: .top, spacing: 0) {
                Button(action: store.retry) {
                    Text("Try Again").font(.headline)
                        .padding(.horizontal, 22).frame(minHeight: 50)
                        .foregroundStyle(Color.primary)
                        .background(Color.brand.opacity(0.16), in: .capsule)
                        .contentShape(.capsule)
                }
                .buttonStyle(.plain)
                .accessibilityIdentifier("load.retry")
                .frame(minHeight: 56)
            }
        }
    }
}

struct Toast: View {
    @Environment(Store.self) private var store

    var body: some View {
        if let t = store.toast {
            Text(t)
                .font(.subheadline.weight(.medium)).lineLimit(2)
                .padding(.horizontal, 16).padding(.vertical, 10)
                .background(Color(.secondarySystemBackground), in: .capsule)
                .overlay(Capsule().strokeBorder(Color(.separator), lineWidth: 0.5))
                .padding(.top, 8).padding(.horizontal, 24)
                .transition(.move(edge: .top).combined(with: .opacity))
                .accessibilityIdentifier("toast")
                .onChange(of: t, initial: true) { _, text in
                    UIAccessibility.post(notification: .announcement, argument: text)
                }
        }
    }
}
