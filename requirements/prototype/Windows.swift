import SwiftUI
import UIKit

/// Ends editing in every mounted frame (hidden windows included) so going Home takes the keyboard down.
/// Drafts are bound to the model, so nothing typed is lost.
@MainActor func endEditing() {
    UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
}

// MARK: - Window menu: one anchored popover for every app

private enum MenuAction: Equatable { case home, close, reload }

/// The shell's window menu, a popover anchored to its button (a popover on iPhone too). Rows are at least
/// 48 pt and layout buttons at least 44 pt: on tablets a layout row first (the current layout marked), then
/// Home Screen and Reload, and Close last. Actions run after the popover has gone, so Home focus and the
/// discard confirmation work. Close and Reload ask first when the app holds an unsaved draft.
/// Actions name their window.
struct WindowMenu<Label: View>: View {
    @Environment(Desktop.self) private var desktop
    let appID: String
    let offersLayouts: Bool
    let goHome: () -> Void
    /// Receives whether the menu's popover is showing (not whether the app's window is open).
    @ViewBuilder let label: (_ isMenuShowing: Bool) -> Label
    @State private var showing = false
    @State private var queued: MenuAction?
    @State private var pending: MenuAction?
    /// Bumped each time the menu opens, so an action queued by an earlier opening is dropped.
    @State private var opening = 0

    var body: some View {
        let title = desktop.app(appID)?.title ?? appID
        Button {
            endEditing()   // the keyboard must not cover the menu's rows
            queued = nil
            opening += 1
            showing = true
        } label: { label(showing) }
            .buttonStyle(.plain)
            .accessibilityLabel("\(title): window menu")
            .accessibilityIdentifier("window.\(appID).menu")
            .popover(isPresented: $showing, attachmentAnchor: .rect(.bounds), arrowEdge: .top) {
                // Fits when it can; otherwise scrolls (large text, phone landscape), so Close stays reachable.
                ViewThatFits(in: .vertical) {
                    panel(title: title)
                    ScrollView { panel(title: title) }.frame(width: 280)
                }
                .presentationCompactAdaptation(.popover)
                .onDisappear(perform: runQueued)
            }
            .alert(pending == .close ? "Close \(title)?" : "Reload \(title)?",
                   isPresented: Binding(get: { pending != nil }, set: { if !$0 { pending = nil } }),
                   presenting: pending) { action in
                Button("Cancel", role: .cancel) {}
                    .accessibilityIdentifier("confirm.cancel")
                Button(action == .close ? "Close and Discard Draft" : "Reload and Discard Draft", role: .destructive) {
                    perform(action)
                }
                .accessibilityIdentifier("confirm.discard")
            } message: { _ in
                Text("\(title) has an unsaved draft. It will be lost.")
            }
    }

    private func panel(title: String) -> some View {
        let current = desktop.snapshot.windows.first { $0.appID == appID }?.layout
        return VStack(spacing: 0) {
            if offersLayouts {
                HStack(spacing: 4) {
                    ForEach(Layout.menuChoices, id: \.self) { l in
                        let selected = current == l
                        Button { desktop.setLayout(appID, l); showing = false } label: {
                            Image(systemName: l.symbol)
                                .font(.title3)
                                .frame(maxWidth: .infinity, minHeight: 44)
                                .background(selected ? Color.accentColor.opacity(0.18) : .clear, in: .rect(cornerRadius: 10))
                                .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(Color.accentColor, lineWidth: selected ? 1.5 : 0))
                                .contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .foregroundStyle(selected ? Color.accentColor : .primary)
                        .accessibilityLabel(l.label)
                        .accessibilityAddTraits(selected ? .isSelected : [])
                        .accessibilityIdentifier("menu.layout.\(l.rawValue)")
                    }
                }
                .padding(8)
                Divider()
            }
            row("Home Screen", "square.grid.3x3", id: "menu.home") { queue(.home) }
            Divider().padding(.leading, 48)
            row("Reload", "arrow.clockwise", id: "menu.reload") { queue(.reload) }
            Divider()
            row("Close \(title)", "xmark", id: "menu.close", destructive: true) { queue(.close) }
        }
        .frame(width: 280)
        .fixedSize(horizontal: false, vertical: true)
    }

    private func row(_ text: String, _ symbol: String, id: String, destructive: Bool = false,
                     action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Image(systemName: symbol).frame(width: 24)
                Text(text).frame(maxWidth: .infinity, alignment: .leading)
            }
            .font(.body)
            .padding(.horizontal, 16)
            .frame(maxWidth: .infinity, minHeight: 48)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .foregroundStyle(destructive ? Color.red : .primary)
        .accessibilityLabel(text)
        .accessibilityIdentifier(id)
    }

    private func queue(_ action: MenuAction) {
        queued = action
        showing = false
    }

    private func runQueued() {
        guard let action = queued else { return }
        queued = nil
        let mine = opening
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(250))   // let the popover finish leaving
            // Stale if the menu reopened meanwhile, or the window has closed.
            guard mine == opening, !showing, desktop.isOpen(appID) else { return }
            switch action {
            case .home: goHome()
            case .close, .reload:
                if desktop.hasUnsavedWork(appID) { pending = action } else { perform(action) }
            }
        }
    }

    private func perform(_ action: MenuAction) {
        switch action {
        case .close: desktop.close(appID)
        case .reload: desktop.reload(appID)
        case .home: goHome()
        }
    }
}

// MARK: - Phone: the front app edge to edge, three dots top centre

struct PhoneStage: View {
    @Environment(Desktop.self) private var desktop
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focus: ShellFocus?
    let metrics: Metrics

    var body: some View {
        let windows = desktop.snapshot.windows
        let home = desktop.snapshot.showingHome || windows.isEmpty
        ZStack {
            ForEach(windows, id: \.appID) { w in
                let isFront = w.appID == windows.last?.appID && !home
                // Every window stays mounted, so Home and rotation never reload an app.
                FrameView(appID: w.appID, loads: w.loads, context: .phone)
                    .overlay(alignment: .top) {
                        if isFront { PhoneDots(appID: w.appID, focus: $focus, goHome: goHome) }
                    }
                    .opacity(isFront ? 1 : 0)
                    .allowsHitTesting(isFront)
                    .accessibilityHidden(!isFront)
            }
            if home {
                HomeScreen(metrics: metrics, focus: $focus, open: open)
                    .transition(.opacity)
            }
        }
        .animation(DotsTiming.shell(reduceMotion: reduceMotion), value: home)
    }

    private func open(_ id: String, keyboard: Bool) { openApp(id, keyboard: keyboard, desktop: desktop, focus: $focus) }
    private func goHome() { returnHome(desktop: desktop, focus: $focus) }
}

/// Opens an app from Home on either stage. From the keyboard, focus moves to its window menu.
@MainActor private func openApp(_ id: String, keyboard: Bool, desktop: Desktop, focus: FocusState<ShellFocus?>.Binding) {
    desktop.open(id)
    focus.wrappedValue = keyboard ? .menu(id) : nil
}

/// Back Home: end editing in every frame, then focus the front app's tile. If its tile is not on Home
/// (an app no longer registered), focus is left alone rather than raising the keyboard for Search.
@MainActor private func returnHome(desktop: Desktop, focus: FocusState<ShellFocus?>.Binding) {
    let front = desktop.front?.appID
    endEditing()
    desktop.goHome()
    if let front, desktop.results.contains(where: { $0.id == front }) {
        focus.wrappedValue = .tile(front)
    } else {
        focus.wrappedValue = nil
    }
}

/// Three dots at the top centre, shown when the app opens, reloads or comes forward, then faded.
/// The 88 × 44 target lies wholly below the top inset, over the bar, clear of the Dynamic Island.
/// Portrait: the dots sit at the top of that target, above the title (the bar lowers its title to make
/// room, adding no row). Landscape: they are centred in the bar's centre slot.
/// Only the dots fade; they stay while focused or while the menu is open.
struct PhoneDots: View {
    @Environment(Desktop.self) private var desktop
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.verticalSizeClass) private var vertical
    let appID: String
    var focus: FocusState<ShellFocus?>.Binding
    let goHome: () -> Void
    @State private var visible = true

    var body: some View {
        let focused = focus.wrappedValue == .menu(appID)
        WindowMenu(appID: appID, offersLayouts: false, goHome: goHome) { isMenuShowing in
            HStack(spacing: 4) { ForEach(0..<3, id: \.self) { _ in Circle().frame(width: 5, height: 5) } }
                .foregroundStyle(.primary)
                .padding(.horizontal, 10).padding(.vertical, 4)
                .glassEffect(.regular, in: .capsule)
                .opacity(visible || focused || isMenuShowing ? 1 : 0)
                .frame(width: 88, height: 44, alignment: vertical == .compact ? .center : .top)
                .contentShape(.rect)
        }
        .focused(focus, equals: .menu(appID))
        .task(id: desktop.revealToken) {
            visible = true
            guard !LaunchOptions.current.uitest else { return }
            try? await Task.sleep(for: DotsTiming.hold(reduceMotion: reduceMotion))
            withAnimation(DotsTiming.fade(reduceMotion: reduceMotion)) { visible = false }
        }
    }
}

// MARK: - Tablet: floating windows, snap previews, stacking

struct TabletStage: View {
    @Environment(Desktop.self) private var desktop
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focus: ShellFocus?
    @State private var preview: Layout?
    let metrics: Metrics

    var body: some View {
        GeometryReader { proxy in
            let stage = CGRect(origin: .zero, size: proxy.size).insetBy(dx: 8, dy: 8)
            let windows = desktop.snapshot.windows
            let home = desktop.snapshot.showingHome || windows.isEmpty
            ZStack(alignment: .topLeading) {
                ForEach(Array(windows.enumerated()), id: \.element.appID) { index, w in
                    TabletWindow(window: w, stage: stage, isFront: index == windows.count - 1,
                                 focus: $focus, preview: $preview, goHome: goHome)
                        .zIndex(Double(index))
                        .opacity(home ? 0 : 1)
                        .allowsHitTesting(!home)
                        .accessibilityHidden(home)
                }
                // Above every window, including the dragged one and any already in the target, and never
                // hit-tested. The same single glass layer as before, plus a white-over-dark outline so the
                // target reads over any window or wallpaper.
                if let preview {
                    let r = Geometry.rect(for: WindowState(appID: "", layout: preview), in: stage)
                    let shape = RoundedRectangle(cornerRadius: 18, style: .continuous)
                    Color.clear
                        .glassEffect(.regular.tint(.white.opacity(0.12)), in: .rect(cornerRadius: 18))
                        .overlay { shape.strokeBorder(.black.opacity(0.55), lineWidth: 5) }
                        .overlay { shape.strokeBorder(.white, lineWidth: 2.5) }
                        .frame(width: r.width, height: r.height)
                        .offset(x: r.minX, y: r.minY)
                        .zIndex(Double(windows.count))
                        .allowsHitTesting(false)
                        .accessibilityElement()
                        .accessibilityLabel("Snap \(preview.label)")
                        .accessibilityIdentifier("snap.preview")
                }
                if home {
                    HomeScreen(metrics: metrics, focus: $focus, open: open)
                        .frame(width: proxy.size.width, height: proxy.size.height)
                        .zIndex(1000)
                        .transition(.opacity)
                }
            }
            .coordinateSpace(.named("stage"))
            .animation(DotsTiming.shell(reduceMotion: reduceMotion), value: home)
            .background {
                Button("Home Screen", action: goHome)
                    .keyboardShortcut("h", modifiers: [.command, .shift])
                    .opacity(0).accessibilityHidden(true)
            }
        }
    }

    private func open(_ id: String, keyboard: Bool) { openApp(id, keyboard: keyboard, desktop: desktop, focus: $focus) }
    private func goHome() { returnHome(desktop: desktop, focus: $focus) }
}

/// A floating or snapped window: one solid title bar (menu, the only title, the app's action) over the frame.
/// Only the title area drags, so the menu button and the action never start a drag.
struct TabletWindow: View {
    @Environment(Desktop.self) private var desktop
    let window: WindowState
    let stage: CGRect
    let isFront: Bool
    var focus: FocusState<ShellFocus?>.Binding
    @Binding var preview: Layout?
    let goHome: () -> Void
    @State private var drag: CGSize = .zero
    @State private var grow: CGSize = .zero
    /// The title bar's height; a window dragged out of a snap is placed with its bar centred under the finger.
    static let titleBarHeight: CGFloat = 52

    var body: some View {
        let base = Geometry.rect(for: window, in: stage)
        let rect = CGRect(x: base.minX + drag.width, y: base.minY + drag.height,
                          width: max(Geometry.minimumSize.width, base.width + grow.width),
                          height: max(Geometry.minimumSize.height, base.height + grow.height))
        let app = desktop.app(window.appID)
        VStack(spacing: 0) {
            titleBar(app: app, base: base)
            FrameView(appID: window.appID, loads: window.loads, context: .window)
        }
        .background(Color(.systemBackground))
        .clipShape(.rect(cornerRadius: 14, style: .continuous))
        .overlay(alignment: .bottomTrailing) { if window.layout == .float { resizeHandle(base) } }
        .shadow(color: .black.opacity(isFront ? 0.35 : 0.18), radius: isFront ? 24 : 10, y: 8)
        .frame(width: rect.width, height: rect.height)
        .offset(x: rect.minX, y: rect.minY)
        .simultaneousGesture(TapGesture().onEnded { desktop.bringToFront(window.appID) })
    }

    private func titleBar(app: AppEntry?, base: CGRect) -> some View {
        HStack(spacing: 8) {
            WindowMenu(appID: window.appID, offersLayouts: true, goHome: goHome) { _ in
                Image(systemName: "ellipsis")
                    .font(.body.weight(.semibold))
                    .frame(width: 44, height: 44)
                    .glassEffect(.regular.interactive(), in: .circle)
                    .contentShape(.circle)
            }
            .focused(focus, equals: .menu(window.appID))
            // A legacy app draws its own title in its bar; the shell does not repeat it.
            Text(app?.frame == .legacy ? "" : (app?.title ?? ""))
                .font(.headline).lineLimit(1)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)
                .accessibilityAddTraits(.isHeader)
                .gesture(dragGesture(base))
            if app?.frame == .versioned { AppInfoButton(appID: window.appID) } else { Color.clear.frame(width: 44, height: 44) }
        }
        .padding(.horizontal, 6)
        .frame(height: Self.titleBarHeight)
        .background(.bar)
    }

    private func dragGesture(_ base: CGRect) -> some Gesture {
        DragGesture(minimumDistance: 4, coordinateSpace: .named("stage"))
            .onChanged { v in
                drag = v.translation
                preview = Geometry.snap(for: v.location, in: stage)
            }
            .onEnded { v in
                if let snap = Geometry.snap(for: v.location, in: stage) {
                    desktop.setLayout(window.appID, snap)
                } else if window.layout == .float {
                    desktop.setFloating(window.appID, rect: base.offsetBy(dx: v.translation.width, dy: v.translation.height), stage: stage)
                } else {
                    // Dragging a snapped window away floats it at its remembered size, under the finger.
                    let size = Geometry.denormal(window.unit, stage).size
                    desktop.setFloating(window.appID, rect: CGRect(x: v.location.x - size.width / 2, y: v.location.y - Self.titleBarHeight / 2,
                                                                  width: size.width, height: size.height), stage: stage)
                }
                drag = .zero
                preview = nil
                desktop.bringToFront(window.appID)
            }
    }

    private func resizeHandle(_ base: CGRect) -> some View {
        Image(systemName: "arrow.up.left.and.arrow.down.right")
            .font(.caption.weight(.semibold))
            .foregroundStyle(.secondary)
            .frame(width: 44, height: 44)
            .contentShape(.rect)
            .gesture(
                DragGesture(coordinateSpace: .named("stage"))
                    .onChanged { grow = $0.translation }
                    .onEnded { v in
                        desktop.setFloating(window.appID, rect: CGRect(origin: base.origin,
                            size: CGSize(width: base.width + v.translation.width, height: base.height + v.translation.height)),
                            stage: stage)
                        grow = .zero
                    }
            )
            .accessibilityElement()
            .accessibilityLabel("Resize")
            .accessibilityIdentifier("window.\(window.appID).resize")
    }
}
