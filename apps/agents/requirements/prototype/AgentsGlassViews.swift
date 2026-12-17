// Part of the AgentsGlass prototype; see AgentsGlass.swift for build, run and capture instructions.

import SwiftUI
import UIKit

// MARK: - Colour (the system's own, plus three kind hues that pass contrast in both appearances)

func dyn(_ light: UInt32, _ dark: UInt32) -> UIColor {
    UIColor { $0.userInterfaceStyle == .dark ? hex(dark) : hex(light) }
}
func hex(_ v: UInt32, _ a: CGFloat = 1) -> UIColor {
    UIColor(red: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: a)
}
enum Hue {
    /// The shared NeoCloud blue for controls (index: Shared iOS controls). Text-safe on the system grounds.
    static let tint = dyn(0x0066CC, 0x409CFF)
    /// The person's own bubble: white text on it passes 4.5:1 in both appearances.
    static let bubble = dyn(0x0066CC, 0x0A5BC4)
    /// Prominent controls: glass ones (Send, Save, Edit Agent…) and the flat fills inside a glass panel (Allow Once,
    /// Retry, Try Again). Glass renders its tint lighter than the colour given: #0066CC came out #007CD4, 4.31:1 under
    /// white. This darker blue is chosen so the rendered glass fill passes 4.5:1 (measured, design 003); a flat fill
    /// uses the same tint. See design 003 for the measured colours.
    static let prominent = dyn(0x00509F, 0x0A5BC4)
    static let container = dyn(0x5E4FD9, 0xAFA6FF)
    static let remote = dyn(0x0066CC, 0x64B5FF)
    static let program = dyn(0x00787A, 0x4FD1C5)
    static let request = dyn(0xC25400, 0xFF9F0A)
    static let added = dyn(0x1F7A33, 0x30D158)
    static let removed = dyn(0xC4271D, 0xFF6961)
    static func kind(_ k: Kind) -> UIColor { switch k { case .container: container; case .remote: remote; case .program: program } }
    /// Secondary text. The system's secondaryLabel (60,60,67 at 60%) is about 3.4:1 on white, under the 4.5:1 the vault
    /// asks of text, so light uses 78% (the earlier prototype's label2 used 75%); dark keeps the system value.
    static let sub = UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 235/255, green: 235/255, blue: 245/255, alpha: 0.6) : UIColor(red: 60/255, green: 60/255, blue: 67/255, alpha: 0.78) }
}
extension Color {
    static let tint = Color(uiColor: Hue.tint)
    static func kind(_ k: Kind) -> Color { Color(uiColor: Hue.kind(k)) }
    static let sub = Color(uiColor: Hue.sub)
}

// MARK: - Layout

/// True when the split view shows one column at a time (a phone, or a narrow iPad window). The sidebar's own size class
/// is compact even beside the chat, so this is read at the window and passed down.
struct SplitCollapsedKey: EnvironmentKey { static let defaultValue = true }
extension EnvironmentValues { var splitCollapsed: Bool { get { self[SplitCollapsedKey.self] } set { self[SplitCollapsedKey.self] = newValue } } }

/// Say something to VoiceOver now (story 011: a new request; story 018: an error).
@MainActor func announce(_ text: String) { AccessibilityNotification.Announcement(text).post() }

// MARK: - Small parts

/// A subtitle whose ending matters (an address's port and path, a command's name): the start is cut, the end kept.
struct EndKeptText: View {
    var text: String; var color: Color
    var parts: (String, String) {
        if text.hasPrefix("ws://") || text.hasPrefix("wss://"), let r = text.range(of: ":", options: .backwards), r.lowerBound > text.index(text.startIndex, offsetBy: 6) {
            return (String(text[..<r.lowerBound]), String(text[r.lowerBound...]))
        }
        if let r = text.range(of: "/", options: .backwards), r.lowerBound > text.startIndex { return (String(text[..<r.lowerBound]), String(text[r.lowerBound...])) }
        return ("", text)
    }
    var body: some View {
        let (head, tail) = parts
        HStack(spacing: 0) {
            Text(head).lineLimit(1).truncationMode(.middle)
            Text(tail).lineLimit(1).truncationMode(.head).layoutPriority(1)
        }
        .font(.subheadline).foregroundStyle(color)
        .accessibilityElement(children: .ignore).accessibilityLabel(text)
    }
}

/// An agent's picture, or its kind's symbol on a pale tile of the kind's hue (approved baseline).
struct AgentTile: View {
    var agent: Agent?; var size: CGFloat = 36
    var body: some View {
        let r = size * 0.28
        Group {
            if let a = agent, a.picture != nil {
                // A stand-in for a person's picture: nothing real is loaded.
                RoundedRectangle(cornerRadius: r).fill(LinearGradient(colors: [.orange, .pink], startPoint: .topLeading, endPoint: .bottomTrailing))
                    .overlay(Text(initials(a.name)).font(.system(size: size * 0.38, weight: .semibold)).foregroundStyle(.white))
            } else if let a = agent {
                RoundedRectangle(cornerRadius: r).fill(Color.kind(a.kind).opacity(0.16))
                    .overlay(Image(systemName: a.kind.symbol).font(.system(size: size * 0.46, weight: .medium)).foregroundStyle(Color.kind(a.kind)))
            } else {
                RoundedRectangle(cornerRadius: r).fill(.quaternary)
                    .overlay(Image(systemName: "person.crop.circle.badge.xmark").font(.system(size: size * 0.44)).foregroundStyle(Color.sub))
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// A code block, table or command keeps its lines and scrolls sideways inside its own box (decision 013).
struct ScrollBox<Content: View>: View {
    var corner: CGFloat = 14
    @ViewBuilder var content: Content
    var body: some View {
        ScrollView(.horizontal) { content.padding(12) }
            .scrollIndicators(.visible)
            .scrollEdgeEffectStyle(.soft, for: .horizontal)
            .mask(HStack(spacing: 0) { Rectangle(); LinearGradient(colors: [.black, .black.opacity(0.25)], startPoint: .leading, endPoint: .trailing).frame(width: 20) })
            .background(Color(uiColor: .tertiarySystemFill), in: RoundedRectangle(cornerRadius: corner))
    }
}

enum Block: Equatable { case heading(Int, String), paragraph(String), bullets([String]), code(String), table(String) }
extension Block { var fit: Fit { switch self { case .code, .table: .scrollInside; default: .wrap } } }
/// A small Markdown block parser for the preview: headings, bullet lists, fenced code, tables, paragraphs.
func blocks(of md: String) -> [Block] {
    var out: [Block] = [], para: [String] = [], items: [String] = [], code: [String] = [], table: [String] = [], inCode = false
    func flush() {
        if !para.isEmpty { out.append(.paragraph(para.joined(separator: " "))); para = [] }
        if !items.isEmpty { out.append(.bullets(items)); items = [] }
        if !table.isEmpty { out.append(.table(table.joined(separator: "\n"))); table = [] }
    }
    for line in md.components(separatedBy: "\n") {
        if line.hasPrefix("```") { if inCode { out.append(.code(code.joined(separator: "\n"))); code = [] } else { flush() }; inCode.toggle(); continue }
        if inCode { code.append(line); continue }
        let t = line.trimmingCharacters(in: .whitespaces)
        if t.isEmpty { flush(); continue }
        if t.hasPrefix("|") { if !para.isEmpty || !items.isEmpty { flush() }; table.append(t); continue }
        if !table.isEmpty { flush() }
        if let h = t.firstIndex(where: { $0 != "#" }), t.hasPrefix("#"), t[h] == " " {
            flush(); out.append(.heading(min(t.distance(from: t.startIndex, to: h), 3), String(t[t.index(after: h)...]))); continue
        }
        if t.hasPrefix("- ") || t.hasPrefix("* ") { if !para.isEmpty { out.append(.paragraph(para.joined(separator: " "))); para = [] }; items.append(String(t.dropFirst(2))); continue }
        if !items.isEmpty { out.append(.bullets(items)); items = [] }
        para.append(t)
    }
    if inCode { out.append(.code(code.joined(separator: "\n"))) }
    flush()
    return out
}


/// Markdown as the agent wrote it, drawn from the same blocks the self-test checks.
struct Markdown: View {
    var text: String
    func inline(_ s: String) -> Text {
        Text((try? AttributedString(markdown: s, options: .init(interpretedSyntax: .inlineOnlyPreservingWhitespace))) ?? AttributedString(s))
    }
    func cells(_ table: String) -> [[String]] {
        table.components(separatedBy: "\n")
            .map { $0.split(separator: "|").map { $0.trimmingCharacters(in: .whitespaces) } }
            .filter { !$0.allSatisfy { $0.allSatisfy { $0 == "-" || $0 == ":" } } }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(Array(blocks(of: text).enumerated()), id: \.offset) { _, b in
                switch b {
                case .paragraph(let s): inline(s).fixedSize(horizontal: false, vertical: true)
                case .heading(let l, let s): inline(s).font(l == 1 ? .title2.bold() : l == 2 ? .title3.weight(.semibold) : .headline).padding(.top, 4).accessibilityAddTraits(.isHeader)
                case .bullets(let items):
                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(Array(items.enumerated()), id: \.offset) { _, i in
                            HStack(alignment: .firstTextBaseline, spacing: 8) { Text("•").foregroundStyle(Color.sub); inline(i).fixedSize(horizontal: false, vertical: true) }
                        }
                    }
                case .code(let s):
                    ScrollBox { Text(s).font(.system(.callout, design: .monospaced)).fixedSize() }
                case .table(let t):
                    let rows = cells(t)
                    ScrollBox {
                        Grid(alignment: .leading, horizontalSpacing: 18, verticalSpacing: 8) {
                            ForEach(Array(rows.enumerated()), id: \.offset) { r, row in
                                GridRow { ForEach(Array(row.enumerated()), id: \.offset) { _, c in Text(c).font(r == 0 ? .subheadline.weight(.semibold) : .subheadline).fixedSize() } }
                                if r == 0 { Divider() }
                            }
                        }
                    }
                }
            }
        }
        .tint(.tint)
    }
}

// MARK: - Sidebar: agents and chats

enum Sel: Hashable { case agent(Int), chat(Int) }

struct AgentRow: View {
    @EnvironmentObject var m: Model
    @ScaledMetric(relativeTo: .body) var scaledTile: CGFloat = 36
    @Environment(\.dynamicTypeSize) var typeSize
    var tile: CGFloat { min(scaledTile, 56) }
    var agent: Agent
    /// The selection pill shows only where the list sits beside the chat; there the row's text turns white.
    @Environment(\.splitCollapsed) var collapsed
    var selected: Bool { m.blankAgent == agent.id && !collapsed }
    var body: some View {
        Group {
            if typeSize.isAccessibilitySize {
                // At accessibility text sizes the row stacks, so the name and subtitle get the whole width.
                VStack(alignment: .leading, spacing: 6) {
                    HStack { AgentTile(agent: agent, size: tile); Spacer(); infoButton }
                    VStack(alignment: .leading, spacing: 2) {
                        Text(agent.name).font(.body).lineLimit(3)
                        subtitle
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("\(agent.name), \(agent.kind.title) agent, \(agent.subtitle)")
                    .accessibilityHint(m.fleet ? "Shows its registration" : "Starts a new chat")
                }
            } else {
                HStack(spacing: 12) {
                    HStack(spacing: 12) {
                        AgentTile(agent: agent, size: tile)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(agent.name).font(.body).lineLimit(1).truncationMode(.tail)
                            subtitle
                        }
                        Spacer(minLength: 4)
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("\(agent.name), \(agent.kind.title) agent, \(agent.subtitle)")
                    .accessibilityHint(m.fleet ? "Shows its registration" : "Starts a new chat")
                    infoButton
                }
            }
        }
        .padding(.vertical, 2)
    }

    @ViewBuilder var subtitle: some View {
        if agent.kind == .container { Text(agent.subtitle).font(.subheadline).foregroundStyle(selected ? Color.white.opacity(0.88) : Color.sub).lineLimit(1) }
                else { EndKeptText(text: agent.subtitle, color: selected ? Color.white.opacity(0.88) : Color.sub) }
    }
    var infoButton: some View {
            Button { m.info = agent.id } label: {
                Image(systemName: "info.circle").font(.title3).frame(width: 44, height: 44).contentShape(Rectangle())
            }
            .buttonStyle(.borderless)
            .foregroundStyle(selected ? Color.white : Color.tint)
            .accessibilityLabel("Details for \(agent.name)")
            .popover(isPresented: Binding(get: { m.info == agent.id }, set: { if !$0 { m.info = nil } })) {
                AgentDetails(agent: agent).presentationCompactAdaptation(.popover)
            }
    }
}

struct ChatRow: View {
    @EnvironmentObject var m: Model
    @Environment(\.dynamicTypeSize) var typeSize
    var chat: Chat
    @Environment(\.splitCollapsed) var collapsed
    var selected: Bool { m.openChat == chat.id && !collapsed }
    var sub: Color { selected ? Color.white.opacity(0.88) : Color.sub }
    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            if typeSize.isAccessibilitySize {
                Text(chat.title).font(.body.weight(.medium)).lineLimit(2).truncationMode(.tail)
                Text(ago(m.now - chat.updated)).font(.subheadline).foregroundStyle(sub).monospacedDigit()
            } else {
                HStack(alignment: .firstTextBaseline) {
                    Text(chat.title).font(.body.weight(.medium)).lineLimit(1).truncationMode(.tail)
                    Spacer(minLength: 8)
                    Text(ago(m.now - chat.updated)).font(.subheadline).foregroundStyle(sub).monospacedDigit()
                }
            }
            HStack(spacing: 6) {
                Text(m.agentName(chat)).font(.subheadline).foregroundStyle(sub).lineLimit(1)
                if chat.background {
                    Label("Working in the background", systemImage: "circle.dotted.circle").labelStyle(.iconOnly)
                        .font(.subheadline).foregroundStyle(selected ? Color.white : Color.tint).symbolEffect(.rotate, options: .repeat(.continuous))
                }
            }
        }
        .padding(.vertical, 3)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(chat.title), with \(m.agentName(chat)), \(ago(m.now - chat.updated))\(chat.background ? ", working in the background" : "")")
    }
}

/// The ⓘ popover: what the agent is, with Edit Agent… (decision 011). It informs; it does not navigate.
struct AgentDetails: View {
    @EnvironmentObject var m: Model
    var agent: Agent
    var rows: [(String, String)] {
        var r: [(String, String)] = [("Type", agent.kind.title)]
        switch agent.kind {
        case .remote:
            r.append(("Address", agent.url))
            if !m.fleet { r.append(("Token", agent.hasToken ? "Stored in the keychain" : "None")) }
        case .container: r.append(("Image", agent.image)); r.append(("Command", agent.command))
        case .program: r.append(("Command", agent.command))
        }
        r.append(("Work folder", agent.folder))
        let n = m.chats.filter { $0.agent == agent.id }.count
        r.append(m.fleet ? ("Chat", "Not available here") : ("Chats", n == 0 ? "None" : "\(n)"))
        return r
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(spacing: 12) {
                AgentTile(agent: agent, size: 48)
                VStack(alignment: .leading, spacing: 2) {
                    Text(agent.name).font(.headline).lineLimit(2)
                    Text("\(agent.kind.title) agent").font(.subheadline).foregroundStyle(Color.sub)
                }
            }
            Grid(alignment: .leading, horizontalSpacing: 14, verticalSpacing: 10) {
                ForEach(rows, id: \.0) { k, v in
                    GridRow {
                        Text(k).font(.subheadline).foregroundStyle(Color.sub).gridColumnAlignment(.leading)
                        Text(v).font(.subheadline).lineLimit(1).truncationMode(.middle)
                    }
                }
            }
            Button { m.info = nil; m.startEdit(agent.id) } label: { Text("Edit Agent…").frame(maxWidth: .infinity) }
                .buttonStyle(.glassProminent).controlSize(.large).tint(Color(uiColor: Hue.prominent))
                .accessibilityIdentifier("details.edit")
        }
        .accessibilityIdentifier("details")
        .padding(20)
        .frame(width: 320)
    }
}

struct Sidebar: View {
    @EnvironmentObject var m: Model
    @Environment(\.splitCollapsed) var collapsed
    var selection: Binding<Sel?>
    var body: some View {
        List(selection: selection) {
            if !(m.agents.isEmpty && m.chats.isEmpty) && !m.loadFailed {
            Section {
                ForEach(m.agents) { a in AgentRow(agent: a).tag(Sel.agent(a.id)) }
            }
            Section("Chats") {
                if m.sortedChats.isEmpty {
                    Text("No Chats").foregroundStyle(Color.sub).selectionDisabled().accessibilityIdentifier("chats.none")
                } else {
                    ForEach(m.sortedChats) { c in ChatRow(chat: c).tag(Sel.chat(c.id)) }
                }
            }
            }
        }
        .listStyle(.sidebar)
        .tint(Color(uiColor: Hue.prominent))
        .overlay {
            if m.agents.isEmpty && m.chats.isEmpty && !m.loadFailed && collapsed {
                ContentUnavailableView {
                    Label("No Agents", systemImage: "sparkles.rectangle.stack")
                } description: {
                    Text(m.fleet ? "Register a remote agent that is already running somewhere, by its ws:// or wss:// address."
                         : "Add an agent that is already running somewhere, runs in a container, or is a program on this machine.")
                }
            }
        }
        .scrollContentBackground(m.agents.isEmpty && m.chats.isEmpty && collapsed ? .hidden : .automatic)
        .navigationTitle("Agents")
        .safeAreaBar(edge: .top) { if m.loadFailed { LoadFailedBanner() } }
        .toolbar {
            // Creation sits bottom-trailing at every size, in thumb reach (Notes, Mail, Reminders).
            ToolbarSpacer(.flexible, placement: .bottomBar)
            ToolbarItem(placement: .bottomBar) {
                Button("Add Agent", systemImage: "plus") { m.startAdd() }.keyboardShortcut("n").accessibilityIdentifier("addAgent")
            }
        }
    }
}

/// The lists did not load: a glass banner under the bar, with Retry (story 018).
struct LoadFailedBanner: View {
    @EnvironmentObject var m: Model
    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(Color(uiColor: Hue.request))
            Text("Your agents and chats didn’t load. Check that NeoCloud is running.").font(.subheadline).fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 4)
            // Flat inside the banner's glass: glass is never nested.
            Button("Retry") { m.retry() }.buttonStyle(.borderedProminent).buttonBorderShape(.capsule).tint(Color(uiColor: Hue.prominent))
        }
        .padding(.leading, 16).padding(.trailing, 8).padding(.vertical, 8)
        .glassEffect(.regular, in: .capsule)
        .padding(.horizontal, 16).padding(.bottom, 6)
        .accessibilityElement(children: .contain)
        .onAppear { announce("Your agents and chats didn’t load.") }
    }
}

// MARK: - Detail: the chat

struct EmptyDetail: View {
    @EnvironmentObject var m: Model
    var body: some View {
        ContentUnavailableView {
            if m.fleet { Label("No Agent Selected", systemImage: "network") } else { Label("No Chat Open", systemImage: "bubble.left.and.text.bubble.right") }
        } description: {
            Text(m.fleet ? (m.agents.isEmpty ? "Register a remote agent by its address to see it here." : "Choose a registration to see its details.")
                 : m.agents.isEmpty
                 ? "Add an agent to talk to: one already running somewhere, one in a container, or a program on this machine."
                 : "Choose an agent to start a chat, or pick up a chat from the list.")
        } actions: {
            if m.agents.isEmpty { Button("Add Agent", systemImage: "plus") { m.startAdd() }.buttonStyle(.glass).controlSize(.large) }
        }
    }
}

struct AgentHeader: View {
    var agent: Agent?; var name: String
    var body: some View {
        HStack(spacing: 8) {
            AgentTile(agent: agent, size: 26)
            Text(name).font(.subheadline.weight(.semibold)).lineLimit(1)
        }
        .accessibilityAddTraits(.isHeader)
    }
}

struct UserBubble: View {
    var text: String
    var body: some View {
        HStack {
            Spacer(minLength: 48)
            Text(text).foregroundStyle(.white).padding(.horizontal, 14).padding(.vertical, 10)
                .background(Color(uiColor: Hue.bubble), in: RoundedRectangle(cornerRadius: 20, style: .continuous))
                .fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityLabel("You: \(text)")
    }
}

struct ThoughtRow: View {
    @EnvironmentObject var m: Model
    var text: String
    var body: some View {
        DisclosureGroup(isExpanded: $m.thoughtsOpen) {
            Text(text).font(.subheadline).foregroundStyle(Color.sub).fixedSize(horizontal: false, vertical: true).padding(.top, 6)
        } label: {
            Label("Thought", systemImage: "brain").font(.subheadline.weight(.medium)).foregroundStyle(Color.sub)
        }
        .tint(Color.sub)
    }
}

struct PlanCard: View {
    var steps: [PlanStep]
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label("Plan", systemImage: "list.bullet.clipboard").font(.subheadline.weight(.semibold))
            ForEach(Array(steps.enumerated()), id: \.offset) { _, s in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Group {
                        switch s.state {
                        case .done: Image(systemName: "checkmark.circle.fill").foregroundStyle(Color(uiColor: Hue.added))
                        case .active: Image(systemName: "circle.inset.filled").foregroundStyle(Color.tint)
                        case .todo: Image(systemName: "circle").foregroundStyle(Color.sub)
                        }
                    }
                    .accessibilityLabel(s.state == .done ? "Done" : s.state == .active ? "In progress" : "To do")
                    Text(s.text).font(.subheadline).foregroundStyle(s.state == .todo ? .secondary : .primary)
                        .strikethrough(false).fixedSize(horizontal: false, vertical: true)
                }
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(uiColor: .secondarySystemBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

struct ToolsRow: View {
    var tools: [String]
    var body: some View {
        let s = toolSummary(tools)
        HStack(spacing: 8) {
            Image(systemName: "wrench.and.screwdriver").foregroundStyle(Color.sub)
            HStack(spacing: 0) {
                if !s.lead.isEmpty { Text(s.lead).layoutPriority(2) }
                Text(s.first).lineLimit(1).truncationMode(.middle)
                if !s.tail.isEmpty { Text(s.tail).layoutPriority(2) }
            }
        }
        .font(.footnote).foregroundStyle(Color.sub).lineLimit(1)
        .accessibilityElement(children: .combine)
    }
}

struct FileRow: View {
    var path: String; var added: Int; var removed: Int
    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: "doc.text").foregroundStyle(Color.sub)
            Text(path).font(.footnote.monospaced()).lineLimit(1).truncationMode(.middle)
            Spacer(minLength: 6)
            Text("+\(added)").foregroundStyle(Color(uiColor: Hue.added))
            Text("−\(removed)").foregroundStyle(Color(uiColor: Hue.removed))
        }
        .font(.footnote.weight(.medium)).monospacedDigit()
        .padding(.horizontal, 12).padding(.vertical, 9)
        .background(Color(uiColor: .secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Changed \(path), \(added) lines added, \(removed) removed")
    }
}

/// The request as the record in the conversation: what was asked and, once answered, the answer. Its buttons live in the
/// composer while it waits (decision 014), so the request can always be answered wherever the transcript is scrolled.
/// While the bar is answering it, the whole command is shown once, in the bar (which is always on screen), not twice;
/// a request waiting its turn, or one the bar cannot answer, and every answered request show it here.
struct RequestCard: View {
    var request: PermissionRequest; var position: Int?; var count: Int; var inBar: Bool
    /// The bar is answering a request (another one, when this card is not inBar). False while Docker or a removed
    /// agent takes the bar: then Next request is not there to point to.
    var barAnswers: Bool = true
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                Image(systemName: "hand.raised.fill").foregroundStyle(Color(uiColor: Hue.request))
                Text("Permission request").font(.subheadline.weight(.semibold))
            }
            Text(request.title).font(.body).fixedSize(horizontal: false, vertical: true)
            if !inBar {
                ScrollBox(corner: 10) { Text(request.detail).font(.system(.footnote, design: .monospaced)).fixedSize() }
                    .accessibilityLabel("Command: \(request.detail)")
            }
            Group {
                if let c = request.chosen {
                    if c == "__stopped" {
                        Label("Stopped before you answered.", systemImage: "stop.circle").foregroundStyle(Color.sub)
                    } else {
                        let label = request.options.first { $0.id == c }?.label ?? c
                        Label("You chose \(label).", systemImage: "checkmark.circle.fill").foregroundStyle(Color.sub)
                    }
                } else if inBar {
                    Label("Answer below", systemImage: "arrow.down.circle").foregroundStyle(Color(uiColor: Hue.request))
                } else if barAnswers {
                    Label("Waiting · select Next request below", systemImage: "clock").foregroundStyle(Color.sub)
                } else {
                    Label("Waiting for an answer", systemImage: "clock").foregroundStyle(Color.sub)
                }
            }
            .font(.subheadline.weight(.medium))
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(uiColor: Hue.request).opacity(inBar ? 0.16 : request.chosen == nil ? 0.08 : 0.05), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        // The card the bar answers is unmistakable: a heavy border, besides its "Answer below" line.
        .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous)
            .strokeBorder(Color(uiColor: Hue.request).opacity(inBar ? 1 : request.chosen == nil ? 0.35 : 0.12), lineWidth: inBar ? 3 : 1))
        .accessibilityElement(children: .combine)
    }
}

struct NoteRow: View {
    var text: String
    var body: some View {
        Text(text).font(.footnote).foregroundStyle(Color.sub).multilineTextAlignment(.center)
            .frame(maxWidth: .infinity).padding(.vertical, 4).fixedSize(horizontal: false, vertical: true)
    }
}

struct Transcript: View {
    @EnvironmentObject var m: Model
    var body: some View {
        let rows = transcriptRows(m.items)
        let waiting = m.waitingRequests
        let barIndex = m.barAnswers ? m.currentRequest?.index : nil
        LazyVStack(alignment: .leading, spacing: 14) {
            if m.openChat == 11 && !m.earlier {
                Button("Show Earlier Messages") { m.earlier = true }
                    .buttonStyle(.borderless).font(.subheadline.weight(.medium)).frame(maxWidth: .infinity, minHeight: 44).padding(.bottom, 4)
            }
            ForEach(Array(rows.enumerated()), id: \.offset) { n, row in
                if startsTurn(rows, n) { AgentHeader(agent: m.current, name: m.chat.map { m.agentName($0) } ?? "").padding(.top, 6) }
                switch row {
                case .tools(let t, _): ToolsRow(tools: t)
                case .item(let it, let i):
                    switch it {
                    case .user(let s): UserBubble(text: s)
                    case .assistant(let s): Markdown(text: s)
                    case .thought(let s): ThoughtRow(text: s)
                    case .plan(let p): PlanCard(steps: p)
                    case .file(let p, let a, let r): FileRow(path: p, added: a, removed: r)
                    case .tool(let t): ToolsRow(tools: [t])
                    case .permission(let p): RequestCard(request: p, position: waiting.firstIndex(of: i), count: waiting.count, inBar: barIndex == i, barAnswers: barIndex != nil).id("req\(i)")
                    case .note(let s): NoteRow(text: s)
                    }
                }
            }
            if m.waiting {
                HStack(spacing: 8) {
                    ProgressView().controlSize(.small)
                    Text(m.pendingPermission ? "Waiting for you…" : "Working…").font(.subheadline).foregroundStyle(Color.sub)
                }
                .accessibilityElement(children: .combine)
            }
        }
    }
    /// The agent's name heads each of its turns: the first non-user row after a user message.
    func startsTurn(_ rows: [TranscriptRow], _ n: Int) -> Bool {
        func isUser(_ r: TranscriptRow) -> Bool { if case .item(.user, _) = r { return true }; if case .item(.note, _) = r { return true }; return false }
        if isUser(rows[n]) { return false }
        return n == 0 || isUser(rows[n - 1])
    }
}

/// A blank chat: nothing exists until the first message (decision 003).
struct BlankChat: View {
    @EnvironmentObject var m: Model
    var body: some View {
        VStack(spacing: 14) {
            AgentTile(agent: m.current, size: 64)
            Text(m.current?.name ?? "").font(.title3.weight(.semibold)).multilineTextAlignment(.center).lineLimit(2)
            Text("Write a message to start. Nothing is saved until you send it.")
                .font(.subheadline).foregroundStyle(Color.sub).multilineTextAlignment(.center)
        }
        .padding(.horizontal, 32)
        .frame(maxWidth: 420)
    }
}

struct ChatView: View {
    @EnvironmentObject var m: Model
    @Environment(\.horizontalSizeClass) var hsc
    /// In Fleet the detail is the registration, so it is titled by the agent, not a chat.
    var title: String { m.fleet ? (m.current?.name ?? "") : m.chat?.title ?? defaultTitle }
    var subtitle: String {
        guard let a = m.current else { return "Removed agent" }
        return m.fleet ? "Remote registration" : "\(a.kind.title) · \(a.name)"
    }
    var body: some View {
        ScrollView {
            Group {
                if m.fleet, let a = m.current {
                    FleetDetail(agent: a).frame(maxWidth: .infinity).containerRelativeFrame(.vertical, alignment: .center)
                } else if m.blankAgent != nil {
                    BlankChat().frame(maxWidth: .infinity).containerRelativeFrame(.vertical, alignment: .center)
                } else {
                    Transcript()
                }
            }
            .padding(.horizontal, hsc == .compact ? 16 : 28)
            .padding(.vertical, 12)
            .frame(maxWidth: 760)
            .frame(maxWidth: .infinity)
        }
        .defaultScrollAnchor(.bottom)
        .scrollEdgeEffectStyle(.soft, for: .all)
        .scrollDismissesKeyboard(.interactively)
        .safeAreaBar(edge: .bottom) { ComposerBar().frame(maxWidth: 760).frame(maxWidth: .infinity) }
        .navigationTitle(title)
        .navigationSubtitle(subtitle)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) { ChatMenu() }
        }
    }
}

/// The chat's menu: Edit Agent… and Delete Chat (red, last). Its questions are anchored to it.
struct ChatMenu: View {
    @EnvironmentObject var m: Model
    var deleting: Bool { if case .deleteChat = m.alert { return true }; if case .stopWork = m.alert { return true }; return false }
    var body: some View {
        Menu {
            if let a = m.current { Button("Edit Agent…", systemImage: "slider.horizontal.3") { m.startEdit(a.id) } }
            // Docker or a removed agent takes the bar, so its Stop is not there; while the agent still waits, Stop is here.
            if m.stopInMenu {
                Button("Stop", systemImage: "stop.fill") { m.stop() }
                    .keyboardShortcut(".", modifiers: .command)
                    .accessibilityHint("Stops the agent. Any waiting request is marked as stopped.")
            }
            if let c = m.openChat {
                Divider()
                Button("Delete Chat", systemImage: "trash", role: .destructive) { m.requestDeleteChat(c) }
            }
        } label: {
            Label("Chat", systemImage: "ellipsis")
        }
        .confirmationDialog(dialogTitle, isPresented: Binding(get: { deleting }, set: { if !$0 && deleting { m.cancelAlert() } }), titleVisibility: .visible) {
            switch m.alert {
            case .deleteChat(let id):
                Button("Delete Chat", role: .destructive) {
                    m.alert = nil
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) { m.confirmDeleteChat(id) }
                }
            case .stopWork(let id):
                Button("Stop and Delete", role: .destructive) { m.deleteChat(id) }
            default: EmptyView()
            }
            Button("Cancel") { m.cancelAlert() }
        } message: {
            Text(dialogMessage)
        }
    }
    var dialogTitle: String { if case .stopWork = m.alert { return "Stop the work in the background?" }; return "Delete this chat?" }
    var dialogMessage: String {
        switch m.alert {
        case .deleteChat(let id): return deleteChatMessage(m.chats.first { $0.id == id }.flatMap { m.agent($0.agent)?.kind } ?? .remote)
        case .stopWork: return "The agent is still doing something for this chat. Deleting the chat stops it."
        default: return ""
        }
    }
}
