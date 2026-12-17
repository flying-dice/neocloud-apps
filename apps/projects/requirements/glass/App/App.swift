import SwiftUI

@main
struct ProjectsStudyApp: App {
  @State private var model = AppModel()
  var body: some Scene {
    WindowGroup {
      WindowFrame(model: model).onAppear { if model.projects.isEmpty && model.phase == .loading { model.load() } }
    }
  }
}

struct WindowFrame: View {
  @Bindable var model: AppModel
  var body: some View {
    if let w = model.options.width {
      ZStack {
        Color.black.opacity(0.85).ignoresSafeArea()
        RootView(model: model)
          .frame(width: w, height: model.options.height ?? 420)
          .clipShape(.rect(cornerRadius: 22))
      }
    } else {
      RootView(model: model)
    }
  }
}

enum Layout {
  case docked, drawer, phone
  static func of(_ w: CGFloat, phoneIdiom: Bool) -> Layout {
    if phoneIdiom { return .phone }
    return w >= 900 ? .docked : (w >= 700 ? .drawer : .phone)
  }
}

private struct LayoutKey: EnvironmentKey { static let defaultValue = Layout.phone }
extension EnvironmentValues { var layoutKind: Layout { get { self[LayoutKey.self] } set { self[LayoutKey.self] = newValue } } }

extension Hue {
  var color: Color { switch self { case .blue: .blue; case .purple: .purple; case .orange: .orange; case .green: .green
    case .pink: .pink; case .teal: .teal; case .indigo: .indigo; case .red: .red } }
}
extension Status {
  var color: Color { switch self { case .todo: .secondary; case .doing: .orange; case .done: .green } }
  var tint: Color { self == .todo ? .gray : color }
}
extension Priority {
  var tint: Color { switch self { case .high: .red; case .medium: .orange; case .low: .gray } }
}

struct RootView: View {
  @Bindable var model: AppModel
  @Environment(\.scenePhase) private var scenePhase
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  var body: some View {
    GeometryReader { geo in
      let layout = Layout.of(geo.size.width, phoneIdiom: UIDevice.current.userInterfaceIdiom == .phone)
      content(layout, width: geo.size.width).environment(\.layoutKind, layout)
    }
    .sheet(item: $model.editor) { _ in EditorView(model: model).interactiveDismissDisabled() }
    .sheet(isPresented: $model.showAddIssue) { AddIssueSheet(model: model) }
    .sheet(isPresented: $model.showNewProject) { NewProjectSheet(model: model) }
    .alert(model.pendingDelete.map { "Delete “\($0.title)”?" } ?? "",
           isPresented: Binding(get: { model.pendingDelete != nil }, set: { if !$0 { model.pendingDelete = nil } }),
           presenting: model.pendingDelete) { d in
      Button("Cancel", role: .cancel) { model.cancelDelete(d.id) }.accessibilityIdentifier("delete.cancel")
      Button("Delete", role: .destructive) { model.confirmDelete(d.id) }.accessibilityIdentifier("delete.confirm")
    } message: { d in Text(deleteMessage(d)) }
    .onChange(of: scenePhase) { _, p in if p != .active { model.didLeave() } }
  }

  func deleteMessage(_ d: PendingDelete) -> String {
    var parts: [String] = []
    if d.underCount > 0 { parts.append("The \(d.underCount) page\(d.underCount == 1 ? "" : "s") under it go too.") }
    if d.keptDrafts > 0 { parts.append("Your kept draft\(d.keptDrafts == 1 ? " is" : "s are") lost.") }
    parts.append("This can’t be undone.")
    return parts.joined(separator: " ")
  }

  @ViewBuilder func content(_ layout: Layout, width: CGFloat) -> some View {
    switch model.phase {
    case .loading:
      LoadingSkeleton()
    case .failed:
      ContentUnavailableView {
        Label("Projects couldn’t load", systemImage: "exclamationmark.triangle")
      } description: { Text("The node didn’t answer. Nothing changed.") } actions: {
        Button("Try Again") { model.retry() }.buttonStyle(.borderedProminent).controlSize(.large).accessibilityIdentifier("state.retry")
      }
      .accessibilityElement(children: .contain).accessibilityIdentifier("state.failed")
    case .unavailable:
      ContentUnavailableView {
        Label("Projects isn’t available", systemImage: "icloud.slash")
      } description: { Text("This node doesn’t offer Projects right now.") } actions: {
        Button("Check Again") { model.retry() }.buttonStyle(.bordered).controlSize(.large).accessibilityIdentifier("state.checkAgain")
      }
      .accessibilityElement(children: .contain).accessibilityIdentifier("state.unavailable")
    case .ready:
      switch layout {
      case .docked:
        NavigationSplitView {
          ProjectList(model: model).navigationSplitViewColumnWidth(min: 180, ideal: min(max(width * 220 / 1032, 200), 340), max: 360)
        } detail: {
          NavigationStack { ProjectScreen(model: model) }
        }
        .toolbar(removing: .sidebarToggle)
      case .phone where model.projects.isEmpty:
        NavigationStack { ProjectScreen(model: model) }
      case .phone:
        NavigationStack {
          ProjectList(model: model)
            .navigationDestination(isPresented: $model.phoneProject) { ProjectScreen(model: model) }
        }
      case .drawer:
        ZStack(alignment: .leading) {
          NavigationStack { ProjectScreen(model: model) }
          if model.drawerOpen {
            Color.black.opacity(0.25).ignoresSafeArea()
              .onTapGesture { model.drawerOpen = false }
              .accessibilityElement().accessibilityLabel("Close Projects").accessibilityAddTraits(.isButton)
              .accessibilityAction { model.drawerOpen = false }
              .accessibilityIdentifier("drawer.scrim")
            NavigationStack { ProjectList(model: model) }
              .frame(width: min(320, width - 60))
              .transition(reduceMotion ? .opacity : .move(edge: .leading))
              .accessibilityAction(.escape) { model.drawerOpen = false }
          }
        }
        .animation(reduceMotion ? nil : .snappy, value: model.drawerOpen)
      }
    }
  }
}

struct LoadingSkeleton: View {
  var body: some View {
    VStack(alignment: .leading, spacing: 16) {
      Label("Site refresh", systemImage: "square.fill").font(.title2.bold())
      Capsule().frame(height: 32)
      HStack(alignment: .top, spacing: 12) {
        ForEach(0..<3) { _ in
          Text("To Do\nWEB-00 Placeholder issue\nWEB-00 Placeholder issue").padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 18))
        }
      }
      Spacer()
    }
    .padding(16)
    .redacted(reason: .placeholder)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("Loading projects")
    .accessibilityIdentifier("state.loading")
  }
}
