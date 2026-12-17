import SwiftUI

struct ProjectList: View {
  @Bindable var model: AppModel
  @Environment(\.layoutKind) private var layout

  var body: some View {
    List {
      Section {
        ForEach(model.projects) { p in
          let current = p.id == model.selectedID
          Button { model.select(p.id) } label: {
            HStack(spacing: 12) {
              ProjectBadge(project: p, size: 32)
              VStack(alignment: .leading, spacing: 2) {
                Text(p.name).font(.body.weight(current ? .semibold : .regular)).lineLimit(2)
                Text("\(p.key) · \(p.open) open").font(.subheadline)
              }
              Spacer(minLength: 0)
              if layout == .phone { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary) }
            }
            .foregroundStyle(Color(uiColor: .label))
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .contentShape(Rectangle())
          }
          .buttonStyle(.plain)
          .disabled(model.isModal)
          .listRowBackground(current && layout != .phone ? Color.accentColor.opacity(0.14) : nil)
          .accessibilityAddTraits(current ? .isSelected : [])
          .accessibilityIdentifier("project.\(p.key)")
        }
      }
      Section {
        Button { model.showNewProject = true } label: {
          Label("New Project", systemImage: "plus").frame(minHeight: 44)
        }
        .disabled(model.isModal)
        .accessibilityIdentifier("project.new")
      }
    }
    .navigationTitle("Projects")
    .toolbar {
      if layout == .drawer {
        ToolbarItem(placement: .cancellationAction) {
          Button("Close", systemImage: "xmark") { model.drawerOpen = false }.accessibilityIdentifier("drawer.close")
        }
      }
      if model.options.installed && layout != .drawer {
        ToolbarItem(placement: .topBarLeading) { LauncherMenu(model: model) }
      }
    }
  }
}

struct LauncherMenu: View {
  var model: AppModel
  @Environment(\.layoutKind) private var layout
  var body: some View {
    Menu("NeoCloud", systemImage: "square.grid.3x3") {
      Button("New Project…", systemImage: "plus") { model.showNewProject = true }
      if layout == .drawer { Button("Show Projects", systemImage: "sidebar.leading") { model.drawerOpen = true } }
      if layout == .phone && model.phoneProject { Button("Show Projects", systemImage: "list.bullet") { model.phoneProject = false } }
    }
    .disabled(model.isModal)
    .accessibilityIdentifier("launcher.menu")
  }
}

struct ProjectBadge: View {
  let project: Project
  var size: CGFloat = 44
  var body: some View {
    Image(systemName: project.symbol)
      .font(.system(size: size * 0.45, weight: .semibold))
      .foregroundStyle(.white)
      .frame(width: size, height: size)
      .background(project.hue.color, in: .rect(cornerRadius: size * 0.28))
      .accessibilityHidden(true)
  }
}
