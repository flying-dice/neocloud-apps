import SwiftUI

struct IssuesView: View {
  var model: AppModel
  let project: Project

  var body: some View {
    List {
      ForEach(project.issues.sorted { $0.n < $1.n }) { i in
        HStack(alignment: .top, spacing: 8) {
          Button { model.openIssueID = i.id } label: {
            VStack(alignment: .leading, spacing: 6) {
              HStack(spacing: 8) {
                Text(i.key).font(.caption.monospaced().weight(.semibold)).foregroundStyle(.secondary)
                if model.lastMovedID == i.id {
                  Text("Just moved").font(.caption.weight(.semibold)).foregroundStyle(.tint)
                    .accessibilityIdentifier("issues.justMoved")
                }
              }
              Text(i.title).foregroundStyle(.primary).lineLimit(3).multilineTextAlignment(.leading)
              IssueChips(issue: i)
            }
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .contentShape(.rect)
          }
          .buttonStyle(.plain)
          .accessibilityLabel(i.spoken + (model.lastMovedID == i.id ? ", just moved" : ""))
          .accessibilityIdentifier("issue.\(i.key)")
          MoveMenu(model: model, project: project, issue: i)
        }
      }
      if project.issues.isEmpty { Text("No issues yet").foregroundStyle(.secondary) }
    }
    .listStyle(.plain)
  }
}

struct IssueChips: View {
  let issue: Issue
  var status = true
  var body: some View {
    ViewThatFits(in: .horizontal) {
      HStack(spacing: 6) { chips }
      VStack(alignment: .leading, spacing: 6) { chips }
    }
  }
  @ViewBuilder private var chips: some View {
    Chip(text: issue.priority.title, symbol: issue.priority.symbol, tint: issue.priority.tint)
    Chip(text: issue.kind.title, symbol: issue.kind.symbol, tint: .indigo)
    if status { Chip(text: issue.status.title, symbol: issue.status.symbol, tint: issue.status.tint) }
  }
}

struct IssueDetail: View {
  var model: AppModel
  let issueID: UUID

  var body: some View {
    if let p = model.selected, let i = p.issues.first(where: { $0.id == issueID }) {
      let moving = model.pending?.issueID == i.id
      List {
        Section {
          VStack(alignment: .leading, spacing: 6) {
            Text("\(p.name) · \(i.key)").font(.subheadline).foregroundStyle(.secondary)
            Text(i.title).font(.title3.bold()).accessibilityAddTraits(.isHeader).accessibilityIdentifier("detail.title")
          }
        }
        Section("Details") {
          LabeledContent("Type", value: i.kind.title)
          LabeledContent("Priority", value: i.priority.title)
          LabeledContent("Status", value: moving ? "Moving…" : i.status.title).accessibilityIdentifier("detail.status")
        }
        Section("Move") {
          ForEach(Status.allCases) { s in
            let n = Status.allCases.firstIndex(of: s) ?? 0
            Button {
              model.beginMove(i.id, revision: i.revision, to: s, in: p.id)
            } label: {
              Label { Text(s == i.status ? "\(s.title) (current)" : "Move to \(s.title)") } icon: { Image(systemName: s.symbol).foregroundStyle(s.color) }
            }
            .keyboardShortcut(KeyEquivalent(Character("\(n + 1)")), modifiers: [.command, .option])
            .disabled(s == i.status || model.pending != nil || model.isModal)
            .accessibilityIdentifier("detail.move.\(s.rawValue)")
          }
        }
      }
      .navigationTitle(i.key)
      .navigationBarTitleDisplayMode(.inline)
    } else {
      ContentUnavailableView("This issue is gone", systemImage: "questionmark.square")
    }
  }
}
