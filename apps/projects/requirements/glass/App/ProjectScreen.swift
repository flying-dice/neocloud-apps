import SwiftUI

struct ProjectScreen: View {
  @Bindable var model: AppModel
  @Environment(\.layoutKind) private var layout
  @Environment(\.dynamicTypeSize) private var type

  var body: some View {
    Group {
      if let p = model.selected {
        VStack(spacing: 0) {
          header(p)
          Group {
            switch model.tab {
            case .board: BoardView(model: model, project: p)
            case .issues: IssuesView(model: model, project: p)
            case .pages: PagesView(model: model, project: p)
            }
          }
          .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background(Color(.systemBackground))
        .safeAreaInset(edge: .bottom, alignment: .trailing) { bottomBar }
      } else {
        ContentUnavailableView {
          Label("No projects yet", systemImage: "folder")
        } description: {
          Text(layout == .docked ? "Use New Project in the list." : "Start your first project.")
        } actions: {
          if layout != .docked {
            Button("New Project") { model.showNewProject = true }
              .buttonStyle(.borderedProminent).controlSize(.large).disabled(model.isModal)
              .accessibilityIdentifier("empty.newProject")
          }
        }
        .accessibilityElement(children: .contain).accessibilityIdentifier("state.empty")
      }
    }
    .navigationTitle(model.selected?.name ?? "Projects")
    .navigationBarTitleDisplayMode(.inline)
    .toolbar {
      if model.selected != nil { ToolbarItem(placement: .principal) { Color.clear.frame(width: 1, height: 1).accessibilityHidden(true) } }
      if layout == .drawer {
        ToolbarItem(placement: .topBarLeading) {
          Button("Projects", systemImage: "sidebar.leading") { model.drawerOpen = true }
            .disabled(model.isModal).accessibilityIdentifier("drawer.open")
        }
      }
      if model.options.installed && layout != .docked {
        ToolbarItem(placement: .topBarTrailing) { LauncherMenu(model: model) }
      }
    }
    .navigationDestination(item: $model.openPageID) { PageReader(model: model, pageID: $0) }
    .navigationDestination(item: $model.openIssueID) { IssueDetail(model: model, issueID: $0) }
  }

  private func header(_ p: Project) -> some View {
    VStack(alignment: .leading, spacing: 10) {
      HStack(alignment: .center, spacing: 12) {
        ProjectBadge(project: p, size: type.isAccessibilitySize ? 32 : 40)
        VStack(alignment: .leading, spacing: 0) {
          Text(p.name).font(.title2.bold()).lineLimit(2).accessibilityAddTraits(.isHeader)
          Text(p.summary).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("project.header")
        Spacer(minLength: 8)
        if layout != .phone && !type.isAccessibilitySize { AddAction(model: model, floating: false) }
      }
      Picker("View", selection: $model.tab) {
        ForEach(Tab.allCases) { Text($0.rawValue).tag($0) }
      }
      .pickerStyle(.segmented)
      .controlSize(.large)
      .frame(maxWidth: layout == .phone ? .infinity : 420, alignment: .leading)
      .accessibilityIdentifier("tabs")
    }
    .padding(.horizontal, 16).padding(.top, 4).padding(.bottom, 10)
  }

  private var bottomBar: some View {
    VStack(alignment: .trailing, spacing: 8) {
      if let n = model.visibleNotice { NoticeView(model: model, notice: n) }
      if (layout == .phone || type.isAccessibilitySize) && model.selected != nil { AddAction(model: model, floating: true) }
    }
    .padding(.horizontal, 16).padding(.bottom, 8)
  }
}

struct AddAction: View {
  var model: AppModel
  let floating: Bool
  var body: some View {
    let pages = model.tab == .pages
    Button(pages ? "New Page" : "Add Issue", systemImage: pages ? "doc.badge.plus" : "plus") {
      if pages { model.newPage(under: nil) } else { model.showAddIssue = true }
    }
    .labelStyle(.titleAndIcon)
    .keyboardShortcut("n", modifiers: .command)
    .disabled(model.isModal)
    .controlSize(.large)
    .modifier(AddStyle(floating: floating))
    .accessibilityIdentifier(pages ? "action.newPage" : "action.addIssue")
  }
}

private struct AddStyle: ViewModifier {
  let floating: Bool
  @ViewBuilder func body(content: Content) -> some View {
    if floating { content.buttonStyle(.glassProminent) } else { content.buttonStyle(.borderedProminent) }
  }
}

struct NoticeView: View {
  var model: AppModel
  let notice: Notice
  var body: some View {
    HStack(spacing: 0) {
      Text(notice.text).font(.subheadline).padding(.leading, 16).padding(.vertical, 8)
        .frame(maxWidth: .infinity, alignment: .leading)
      if let u = notice.undo {
        Button { model.undo(u) } label: {
          Text("Undo").bold().padding(.horizontal, 8).frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        }
        .accessibilityIdentifier("notice.undo")
      }
      Button { model.notice = nil } label: {
        Image(systemName: "xmark").frame(width: 44, height: 44).contentShape(.rect)
      }
      .accessibilityLabel("Dismiss")
      .accessibilityIdentifier("notice.dismiss")
    }
    .padding(.trailing, 2)
    .frame(maxWidth: 520)
    .glassEffect(.regular, in: .rect(cornerRadius: 22))
    .accessibilityElement(children: .contain)
    .accessibilityIdentifier("notice")
  }
}
