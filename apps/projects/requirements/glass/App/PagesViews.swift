import SwiftUI

struct PagesView: View {
  var model: AppModel
  let project: Project

  var body: some View {
    List {
      ForEach(flat(nil, 0), id: \.0.id) { page, depth in
        let kept = model.drafts[page.id] != nil
        Button { model.openPageID = page.id } label: {
          HStack(spacing: 10) {
            Image(systemName: depth == 0 ? "doc.text" : "arrow.turn.down.right").foregroundStyle(.secondary)
            Text(page.title).lineLimit(1).foregroundStyle(.primary)
            Spacer(minLength: 4)
            if kept { Chip(text: "Draft", symbol: "pencil", tint: .orange) }
          }
          .padding(.leading, CGFloat(min(depth, 4)) * 20)
          .frame(minHeight: 44).contentShape(.rect)
        }
        .accessibilityLabel("\(page.title)\(depth > 0 ? ", level \(depth + 1)" : "")\(kept ? ", kept draft" : "")")
        .accessibilityIdentifier("page.\(page.title)")
      }
      if project.pages.isEmpty { Text("No pages yet").foregroundStyle(.secondary) }
    }
  }

  func flat(_ parent: UUID?, _ d: Int) -> [(Page, Int)] {
    project.children(of: parent).flatMap { [($0, d)] + flat($0.id, d + 1) }
  }
}

func pageTrail(_ p: Project, _ parent: UUID?) -> [String] {
  var out: [String] = []
  var cur = parent
  while let c = cur, let pg = p.pages.first(where: { $0.id == c }) { out.insert(pg.title, at: 0); cur = pg.parent }
  return [p.name] + out
}

struct PageReader: View {
  var model: AppModel
  let pageID: UUID

  var body: some View {
    if let p = model.selected, let page = p.pages.first(where: { $0.id == pageID }) {
      ScrollView {
        VStack(alignment: .leading, spacing: 12) {
          HStack(spacing: 8) {
            ProjectBadge(project: p, size: 22)
            Text(pageTrail(p, page.parent).joined(separator: " › ")).font(.subheadline).foregroundStyle(.secondary)
          }
          .accessibilityElement(children: .combine)
          .accessibilityIdentifier("reader.trail")
          Text(page.title).font(.title.bold()).accessibilityAddTraits(.isHeader).accessibilityIdentifier("reader.title")
          if model.drafts[pageID] != nil {
            Label("You have a kept draft. Edit to carry on.", systemImage: "pencil").font(.subheadline.weight(.semibold))
          }
          Text(page.body.isEmpty ? "Empty page" : page.body)
            .foregroundStyle(page.body.isEmpty ? .secondary : .primary)
            .textSelection(.enabled)
            .accessibilityIdentifier("reader.body")
          let kids = p.children(of: pageID)
          if !kids.isEmpty {
            Text("Pages under this").font(.headline).padding(.top, 12)
            ForEach(kids) { k in
              Button { model.openPageID = k.id } label: { Text(k.title).frame(minHeight: 44).contentShape(.rect) }.accessibilityIdentifier("reader.child.\(k.title)")
            }
          }
        }
        .frame(maxWidth: 680, alignment: .leading).frame(maxWidth: .infinity).padding(20)
      }
      .background(Color(.systemBackground))
      .navigationTitle(page.title)
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          Menu("More", systemImage: "ellipsis") {
            Button("New Page Under This", systemImage: "doc.badge.plus") { model.newPage(under: pageID) }.accessibilityIdentifier("reader.newChild")
            Button("Delete Page…", systemImage: "trash", role: .destructive) { model.requestDelete(pageID) }.accessibilityIdentifier("reader.delete")
          }
          .disabled(model.isModal)
          .accessibilityIdentifier("reader.more")
        }
        ToolbarItem(placement: .topBarTrailing) {
          Button("Edit") { model.edit(pageID) }
            .keyboardShortcut("e", modifiers: .command)
            .disabled(model.isModal)
            .accessibilityIdentifier("reader.edit")
        }
      }
    } else {
      ContentUnavailableView("This page is gone", systemImage: "doc", description: Text("It was deleted."))
    }
  }
}
