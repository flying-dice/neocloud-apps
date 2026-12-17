import SwiftUI

struct BoardView: View {
  var model: AppModel
  let project: Project
  @Environment(\.layoutKind) private var layout
  @Environment(\.dynamicTypeSize) private var type

  var body: some View {
    GeometryReader { geo in
      Group {
        if type.isAccessibilitySize {
          ScrollView { VStack(spacing: 16) { lanes(width: nil, scrolls: false) }.padding(16) }
        } else if layout == .phone && geo.size.width < 640 {
          ScrollView(.horizontal) {
            HStack(alignment: .top, spacing: 12) { lanes(width: min(geo.size.width - 64, 420), scrolls: true) }
              .scrollTargetLayout()
              .padding(.horizontal, 16)
          }
          .scrollTargetBehavior(.viewAligned)
          .scrollIndicators(.hidden)
          .accessibilityIdentifier("board.pager")
        } else {
          HStack(alignment: .top, spacing: 12) { lanes(width: nil, scrolls: true) }.padding(.horizontal, 16)
        }
      }
    }
    .accessibilityElement(children: .contain)
    .accessibilityIdentifier("board")
  }

  @ViewBuilder func lanes(width: CGFloat?, scrolls: Bool) -> some View {
    ForEach(Status.allCases) { s in
      Lane(model: model, project: project, status: s, scrolls: scrolls)
        .frame(width: width)
        .frame(maxWidth: width == nil ? .infinity : nil)
    }
  }
}

struct Lane: View {
  var model: AppModel
  let project: Project
  let status: Status
  let scrolls: Bool
  @State private var targeted = false

  var body: some View {
    Group {
      if scrolls { ScrollView { column.padding(.bottom, 96) }.scrollBounceBehavior(.basedOnSize) } else { column }
    }
    .dropDestination(for: String.self) { items, _ in
      guard let payload = items.first, case let (id, rev)? = IssuePayload.parse(payload),
            let issue = project.issues.first(where: { $0.id == id }), issue.status != status else { return false }
      model.beginMove(id, revision: rev, to: status, in: project.id)
      return true
    } isTargeted: { targeted = $0 }
  }

  private var column: some View {
    let items = project.lane(status)
    return VStack(alignment: .leading, spacing: 10) {
      HStack {
        Label { Text(status.title) } icon: { Image(systemName: status.symbol).foregroundStyle(status.color) }
          .font(.headline)
        Spacer()
        Text("\(items.count)").font(.subheadline.monospacedDigit()).foregroundStyle(.secondary)
      }
      .padding(.horizontal, 4)
      .accessibilityElement(children: .combine)
      .accessibilityLabel("\(status.title), \(items.count)")
      .accessibilityAddTraits(.isHeader)
      ForEach(items) { IssueCard(model: model, project: project, issue: $0) }
      if items.isEmpty {
        Text("No issues").font(.subheadline).foregroundStyle(.secondary).frame(maxWidth: .infinity, minHeight: 56)
      }
    }
    .padding(10)
    .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 18))
    .overlay { if targeted { RoundedRectangle(cornerRadius: 18).strokeBorder(Color.accentColor, lineWidth: 2) } }
    .accessibilityElement(children: .contain)
    .accessibilityIdentifier("lane.\(status.rawValue)")
  }
}

enum IssuePayload {
  static func make(_ i: Issue) -> String { "\(i.id.uuidString)|\(i.revision)" }
  static func parse(_ s: String) -> (UUID, Int)? {
    let parts = s.split(separator: "|")
    guard parts.count == 2, let id = UUID(uuidString: String(parts[0])), let rev = Int(parts[1]) else { return nil }
    return (id, rev)
  }
}

struct IssueCard: View {
  var model: AppModel
  let project: Project
  let issue: Issue
  @Environment(\.dynamicTypeSize) private var type

  var body: some View {
    let moving = model.pending?.issueID == issue.id
    ZStack(alignment: .topTrailing) {
      Button { model.openIssueID = issue.id } label: {
        VStack(alignment: .leading, spacing: 6) {
          Text(issue.key).font(.caption.monospaced().weight(.semibold)).foregroundStyle(.secondary)
            .frame(minHeight: 32, alignment: .center)
            .padding(.trailing, type.isAccessibilitySize ? 52 : 90)
          Text(issue.title).font(.body.weight(.semibold)).foregroundStyle(.primary)
            .lineLimit(type.isAccessibilitySize ? 6 : 3).multilineTextAlignment(.leading)
          IssueChips(issue: issue, status: false)
          if moving { Label("Moving…", systemImage: "arrow.right").font(.caption.weight(.semibold)).foregroundStyle(.secondary) }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(.rect)
      }
      .buttonStyle(.plain)
      .accessibilityLabel(issue.spoken + (moving ? ", moving" : ""))
      .accessibilityHint("Shows details")
      .accessibilityActions {
        ForEach(Status.allCases.filter { $0 != issue.status }) { s in
          Button("Move to \(s.title)") { model.beginMove(issue.id, revision: issue.revision, to: s, in: project.id) }
        }
      }
      .accessibilityIdentifier("card.\(issue.key)")
      MoveMenu(model: model, project: project, issue: issue).padding(.top, 2).padding(.trailing, 4)
    }
    .background(Color(.tertiarySystemBackground), in: .rect(cornerRadius: 12))
    .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Color(.separator).opacity(0.6)))
    .opacity(moving ? 0.6 : 1)
    .draggable(IssuePayload.make(issue))
  }
}

struct MoveMenu: View {
  var model: AppModel
  let project: Project
  let issue: Issue
  @Environment(\.dynamicTypeSize) private var type

  var body: some View {
    Menu {
      ForEach(Status.allCases.filter { $0 != issue.status }) { s in
        Button("Move to \(s.title)", systemImage: s.symbol) { model.beginMove(issue.id, revision: issue.revision, to: s, in: project.id) }
          .accessibilityIdentifier("move.\(issue.key).\(s.rawValue)")
      }
    } label: {
      Group {
        if type.isAccessibilitySize { Image(systemName: "arrow.left.arrow.right") } else { Label("Move", systemImage: "arrow.left.arrow.right") }
      }
      .font(.subheadline.weight(.semibold))
      .lineLimit(1)
      .padding(.horizontal, 8)
      .frame(minWidth: 44, minHeight: 44)
      .contentShape(.rect)
    }
    .disabled(model.pending != nil || model.isModal)
    .accessibilityLabel("Move \(issue.key)")
    .accessibilityIdentifier("card.\(issue.key).move")
  }
}

struct Chip: View {
  let text: String
  let symbol: String
  let tint: Color
  var body: some View {
    HStack(spacing: 4) {
      Image(systemName: symbol).foregroundStyle(tint)
      Text(text).foregroundStyle(.primary)
    }
    .font(.caption.weight(.semibold))
    .padding(.horizontal, 8).padding(.vertical, 4)
    .background(tint.opacity(0.16), in: .capsule)
    .accessibilityElement(children: .combine)
  }
}
