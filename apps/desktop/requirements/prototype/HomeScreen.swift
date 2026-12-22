import SwiftUI

/// Where keyboard focus can be in the shell. Stages own it so opening and returning can move it.
enum ShellFocus: Hashable { case search, tile(String), menu(String) }

/// Home: the results area above one Search field. The field sits outside every state branch, so it keeps
/// its identity, focus and keyboard while results change, including to none.
/// Phone: results fill from the top and Search sits 12 pt above the bottom inset or keyboard.
/// Tablet: grid and Search are one group, at most 720 pt wide and centred; the results area keeps the
/// full grid's height, so Search does not move when results shrink.
struct HomeScreen: View {
    @Environment(Desktop.self) private var desktop
    @Environment(\.dynamicTypeSize) private var typeSize
    let metrics: Metrics
    var focus: FocusState<ShellFocus?>.Binding
    let open: (String, Bool) -> Void
    /// Grows with Dynamic Type, like the field itself.
    @ScaledMetric(relativeTo: .body) private var searchHeight: CGFloat = 48

    private var columns: Int { typeSize.isAccessibilitySize ? max(2, metrics.columns - 2) : metrics.columns }

    var body: some View {
        @Bindable var desktop = desktop
        GeometryReader { proxy in
            let available = max(0, proxy.size.height - searchHeight - metrics.searchGap * 2)
            VStack(spacing: metrics.searchGap) {
                resultsArea
                    .frame(maxWidth: .infinity)
                    .frame(height: metrics.isPhone ? available : min(available, reservedHeight), alignment: .top)
                SearchField(query: $desktop.query, focus: focus, enabled: desktop.catalog == .loaded && !desktop.apps.isEmpty,
                            submit: submit)
                    .frame(width: metrics.searchWidth)
            }
            .frame(width: min(proxy.size.width, metrics.groupWidth))
            .padding(.bottom, metrics.searchGap)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: metrics.isPhone ? .bottom : .center)
        }
        .background {
            // Cmd+K and Ctrl+K both focus Search.
            Group {
                Button("Search apps") { focus.wrappedValue = .search }.keyboardShortcut("k", modifiers: .command)
                Button("Search apps") { focus.wrappedValue = .search }.keyboardShortcut("k", modifiers: .control)
            }
            .opacity(0).accessibilityHidden(true)
        }
    }

    /// The height of the whole registry's grid, so the tablet group does not jump as results filter.
    private var reservedHeight: CGFloat {
        let rows = CGFloat(max(1, (max(desktop.apps.count, 1) + columns - 1) / columns))
        let row = metrics.tile + (typeSize.isAccessibilitySize ? 110 : 60)
        return max(260, rows * row + (rows - 1) * metrics.rowGap + metrics.padding)
    }

    private func submit() {
        if let app = desktop.firstMatch { open(app.id, true) } else { focus.wrappedValue = .search }
    }

    @ViewBuilder private var resultsArea: some View {
        switch desktop.catalog {
        case .loading:
            StatusCard(id: "home.loading") { ProgressView("Loading apps").controlSize(.large).padding(32) }
        case .failed, .offline:
            let offline = desktop.catalog == .offline
            StatusCard(id: offline ? "home.offline" : "home.failed") {
                ContentUnavailableView {
                    Label(offline ? "You’re Offline" : "Couldn’t Load Apps",
                          systemImage: offline ? "wifi.slash" : "exclamationmark.triangle")
                } description: {
                    Text(offline ? "Open apps stay loaded. Connect, then try again." : "The app list didn’t arrive. Open apps stay loaded.")
                } actions: {
                    Button("Try Again") { Task { await desktop.loadRegistry() } }
                        .buttonStyle(.borderedProminent)
                        .controlSize(.large)
                        .accessibilityIdentifier("home.retry")
                }
            }
        case .loaded where desktop.apps.isEmpty:
            StatusCard(id: "home.noapps") {
                ContentUnavailableView("No Apps Yet", systemImage: "square.grid.3x3",
                                       description: Text("Apps appear here when they’re installed on this NeoCloud node."))
            }
        case .loaded where desktop.results.isEmpty:
            StatusCard(id: "home.empty") { ContentUnavailableView.search(text: desktop.query) }
        case .loaded:
            grid
        }
    }

    private var grid: some View {
        ScrollView {
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8, alignment: .top), count: columns),
                      spacing: metrics.rowGap) {
                ForEach(desktop.results) { app in
                    AppTile(app: app, size: metrics.tile, isOpen: desktop.isOpen(app.id)) {
                        self.open(app.id, focus.wrappedValue == .tile(app.id))
                    }
                    .focused(focus, equals: .tile(app.id))
                }
            }
            .padding(.top, metrics.padding)   // horizontal padding comes once, from the group width
        }
        .scrollBounceBehavior(.basedOnSize)
        .scrollDismissesKeyboard(.never)   // scrolling results must not drop the keyboard or focus
    }
}

/// A solid, readable card for Home states over the bright wallpaper (no glass under content).
/// It hugs its content, is centred in the results area and scrolls when large text or landscape needs it.
private struct StatusCard<Content: View>: View {
    let id: String
    @ViewBuilder let content: () -> Content

    var body: some View {
        ViewThatFits(in: .vertical) {
            card.frame(maxWidth: .infinity, maxHeight: .infinity)
            ScrollView { card.padding(.vertical, 8) }.scrollBounceBehavior(.basedOnSize)
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier(id)
    }

    private var card: some View {
        content()
            .fixedSize(horizontal: false, vertical: true)
            .padding(.vertical, 8)
            .frame(maxWidth: 420)
            .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 24, style: .continuous))
            .frame(maxWidth: .infinity)
    }
}

/// A Home Screen tile: the app's colour as a lit square, its symbol in white, its title on the wallpaper.
struct AppTile: View {
    let app: AppEntry
    let size: CGFloat
    let isOpen: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 6) {
                RoundedRectangle(cornerRadius: size * 0.225, style: .continuous)
                    .fill(app.color.gradient)
                    .frame(width: size, height: size)
                    .overlay {
                        Image(systemName: app.symbol)
                            .font(.system(size: size * 0.44, weight: .medium))
                            .foregroundStyle(.white)
                    }
                    .shadow(color: .black.opacity(0.25), radius: 3, y: 2)
                Text(app.title)
                    .font(.footnote.weight(.medium))
                    .foregroundStyle(.white)
                    // A tight dark halo keeps white titles legible over the gold and pink regions.
                    .shadow(color: .black.opacity(0.75), radius: 1.5, y: 0.5)
                    .shadow(color: .black.opacity(0.45), radius: 4)
                    .lineLimit(3).minimumScaleFactor(0.75).multilineTextAlignment(.center)
                Circle().fill(.white.opacity(isOpen ? 0.95 : 0)).frame(width: 4, height: 4)
            }
            .frame(maxWidth: .infinity, minHeight: 44)
            .contentShape(.rect)
        }
        .buttonStyle(TileStyle())
        .accessibilityLabel(app.title)
        .accessibilityValue(isOpen ? "Open" : "")
        .accessibilityHint(app.detail)
        .accessibilityIdentifier("tile.\(app.id)")
    }
}

private struct TileStyle: ButtonStyle {
    @Environment(\.isFocused) private var focused
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.92 : 1)
            .padding(4)
            .overlay {
                RoundedRectangle(cornerRadius: 18, style: .continuous).strokeBorder(.white, lineWidth: focused ? 3 : 0)
            }
            .animation(reduceMotion ? nil : .snappy(duration: 0.15), value: configuration.isPressed)
    }
}

/// The single Search apps field. Proposal: a tinted Liquid Glass capsule with full-strength primary ink.
/// Reduce Transparency, Increase Contrast and `-search opaque` use the shipping opaque field.
struct SearchField: View {
    @Binding var query: String
    var focus: FocusState<ShellFocus?>.Binding
    let enabled: Bool
    let submit: () -> Void

    var body: some View {
        HStack(spacing: 0) {
            // The magnifier and the field's padding focus the field; the field handles its own taps and typing.
            HStack(spacing: 6) {
                Image(systemName: "magnifyingglass").fontWeight(.semibold).accessibilityHidden(true)
                TextField("Search apps", text: $query,
                          prompt: Text("Search apps").foregroundStyle(Color.primary.opacity(0.75)))
                    .focused(focus, equals: .search)
                    .submitLabel(.go)
                    .autocorrectionDisabled()
                    .textInputAutocapitalization(.never)
                    .onSubmit(submit)
                    .onKeyPress(.escape) { clear(); return .handled }
                    .accessibilityLabel("Search apps")
                    .accessibilityIdentifier("home.search")
            }
            .padding(.leading, 14)
            .padding(.trailing, query.isEmpty ? 14 : 4)
            .frame(maxWidth: .infinity, minHeight: 48, maxHeight: .infinity)
            .contentShape(.rect)
            .onTapGesture { focus.wrappedValue = .search }
            // Clear sits beside the field, outside the focusing gesture, as its own 44 × 44 button.
            if !query.isEmpty {
                Button(action: clear) {
                    Image(systemName: "xmark.circle.fill")
                        .frame(width: 44, height: 44)
                        .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .padding(.trailing, 2)
                .accessibilityLabel("Clear")
                .accessibilityIdentifier("home.search.clear")
            }
        }
        .foregroundStyle(.primary)
        .font(.body)
        .fixedSize(horizontal: false, vertical: true)
        .disabled(!enabled)
        .background { SearchSurface() }
        // Field and Clear stay separate accessibility elements, each with only its own frame.
        .accessibilityElement(children: .contain)
    }

    private func clear() {
        query = ""
        focus.wrappedValue = .search
    }
}

/// The field's surface, drawn behind it and never hit-tested or exposed to accessibility, so the glass
/// cannot claim the field's or Clear's touches. Not interactive glass.
private struct SearchSurface: View {
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.colorSchemeContrast) private var contrast

    var body: some View {
        let dark = scheme == .dark
        Group {
            if LaunchOptions.current.opaqueSearch || reduceTransparency || contrast == .increased {
                Capsule().fill(Color(hex: dark ? 0x29292e : 0xf5f5f7))
                    .overlay(Capsule().strokeBorder(Color(hex: dark ? 0x84848c : 0x82828a)))
            } else {
                // The tint keeps ink contrast over the gold and pink regions in both appearances.
                Color.clear.glassEffect(.regular.tint(dark ? .black.opacity(0.5) : .white.opacity(0.65)), in: .capsule)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
