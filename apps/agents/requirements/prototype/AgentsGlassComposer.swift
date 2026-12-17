// Part of the AgentsGlass prototype; see AgentsGlass.swift for build, run and capture instructions.

import SwiftUI
import UIKit

// MARK: - The composer: one glass bar that is the message field, or the answer to a request, or what to do instead

struct ComposerBar: View {
    @EnvironmentObject var m: Model
    @Namespace var glass
    @FocusState var focused: Bool
    var body: some View {
        GlassEffectContainer(spacing: 10) {
            VStack(alignment: .leading, spacing: 8) {
                if let e = m.composerError, !m.pendingPermission {
                    Label(e, systemImage: "exclamationmark.circle.fill")
                        .font(.footnote.weight(.medium)).foregroundStyle(Color(uiColor: Hue.removed))
                        .padding(.horizontal, 14).padding(.vertical, 8)
                        .glassEffect(.regular, in: .capsule)
                        .glassEffectID("error", in: glass)
                        .onAppear { announce(e) }
                }
                if m.fleet {
                    FleetComposer().glassEffectID("bar", in: glass)
                } else if m.orphan {
                    InfoPanel(symbol: "person.crop.circle.badge.xmark", title: "This chat can’t continue",
                              text: "Its agent was removed. You can still read it, or delete it from the chat’s menu.", stopHint: m.stopInMenu)
                        .glassEffectID("bar", in: glass)
                } else if m.engineDown(m.current?.kind) {
                    DockerPanel().glassEffectID("bar", in: glass)
                } else if let c = m.currentRequest {
                    // .id(key): a new view per request, so its inner scroll position and arming state never carry over.
                    AnswerPanel(request: c.request, key: c.key, position: m.requestPosition?.index ?? 0, count: m.waitingRequests.count)
                        .id("\(c.key)#\(m.shown)").glassEffectID("bar", in: glass)
                } else {
                    field
                }
            }
            .padding(.horizontal, 12).padding(.bottom, 8).padding(.top, 4)
            .animation(.smooth(duration: 0.35), value: m.currentRequest?.key)
            .animation(.smooth(duration: 0.35), value: m.composerError)
        }
    }
    var canSend: Bool { m.waiting || !m.composer.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
    /// At rest the field is one line of glass. Once the person focuses it, types, or the agent is working, a second row
    /// opens beneath the text with the effort chosen for the next message and Send (or Stop).
    var expanded: Bool { focused || !m.composer.isEmpty || m.waiting }
    /// The chip and the button are flat inside the card's glass (glass is never nested).
    var field: some View {
        VStack(alignment: .leading, spacing: 10) {
            TextField(composerPlaceholder(agent: m.current?.name ?? "", answering: false), text: $m.composer, axis: .vertical)
                .lineLimit(1...5)
                .focused($focused)
                .padding(.horizontal, expanded ? 6 : 8).padding(.top, expanded ? 4 : 0)
                .onChange(of: m.composer) { if m.composerError != nil && !m.composer.isEmpty { m.composerError = nil }; m.scheduleArrival() }
            if expanded {
                HStack(spacing: 10) {
                    EffortMenu()
                    Spacer(minLength: 8)
                    // Icon-only at the large control size, disabled (and dimmed) until there is something to send. Stop
                    // stays enabled while the agent works.
                    Button(m.waiting ? "Stop" : "Send", systemImage: m.waiting ? "stop.fill" : "arrow.up") {
                        if m.waiting { m.stop() } else { m.send() }
                    }
                    .labelStyle(.iconOnly)
                    .contentTransition(.symbolEffect(.replace))
                    .foregroundStyle(canSend ? Color(uiColor: .systemBackground) : Color.secondary)
                    .buttonStyle(.borderedProminent)
                    .buttonBorderShape(.circle)
                    .controlSize(.large)
                    .disabled(!canSend)
                    .keyboardShortcut(m.waiting ? "." : .return, modifiers: .command)
                }
                .transition(.opacity)
            }
        }
        .padding(.horizontal, expanded ? 14 : 12).padding(.vertical, expanded ? 12 : 13)
        .glassEffect(.regular, in: RoundedRectangle(cornerRadius: expanded ? 28 : 24, style: .continuous))
        .glassEffectID("bar", in: glass)
        .animation(.smooth(duration: 0.25), value: expanded)
        .onAppear { if m.focusComposer { focused = true } }
    }
}

/// The effort selector: a menu of the efforts with a checkmark on the current one, in a plain capsule.
struct EffortMenu: View {
    @EnvironmentObject var m: Model
    var body: some View {
        Menu {
            Picker("Effort", selection: $m.effort) {
                ForEach(Effort.allCases) { e in Label(e.rawValue, systemImage: e.symbol).tag(e) }
            }
        } label: {
            Label(m.effort.rawValue, systemImage: m.effort.symbol)
        }
        .buttonStyle(.bordered)
        .buttonBorderShape(.capsule)
        .foregroundStyle(.primary)
        .tint(.secondary)
        .accessibilityLabel("Effort")
        .accessibilityValue(m.effort.rawValue)
    }
}

/// A waiting request's options, in the agent's order. The panel is the bar's one glass shape; everything inside it is
/// flat (no glass on glass). Only an option the agent marks as allowing once is filled (prominentOption); persistent
/// options are plain and say so to VoiceOver. Stop sits with them: waiting counts as working.
struct AnswerPanel: View {
    @EnvironmentObject var m: Model
    @Environment(\.verticalSizeClass) var vsc
    @Environment(\.dynamicTypeSize) var typeSize
    var request: PermissionRequest; var key: String; var position: Int; var count: Int
    /// The options take taps only after this request has been in the bar for a moment, so a tap meant for the message
    /// field, or for the previous request, cannot answer it (review finding 2). Arming lives in the model, keyed by
    /// the request, so it restarts for each request and each chat, and the model refuses a tap that is not armed.
    static let armDelay: Duration = .milliseconds(800)
    var armed: Bool { m.armedKey == key }
    var filled: String? { prominentOption(request) }
    /// The panel never takes more than this; beyond it the title, command and options scroll under the pinned header
    /// (Stop stays reachable). Lower on a short (landscape phone) screen.
    @State private var detailsHeight: CGFloat?
    var maxHeight: CGFloat { vsc == .compact ? 190 : typeSize.isAccessibilitySize ? 440 : 380 }
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            header
            // Fit short content without reserving the full scrolling allowance on iPad.
            ScrollView(.vertical) {
                details.onGeometryChange(for: CGFloat.self) { ceil($0.size.height) } action: { detailsHeight = $0 }
            }
            // The header uses 44 points, spacing 10 and outer padding 28.
            .frame(height: min(detailsHeight ?? maxHeight, maxHeight - 82))
            .scrollBounceBehavior(.basedOnSize)
        }
        .padding(14)
        .glassEffect(.regular, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Permission request: \(request.title)")
        // Runs once per request key: a new request, or the same place in another chat, restarts it; leaving cancels it.
        .task(id: key) {
            m.armedKey = nil
            announce("The agent asks: \(request.title)")
            try? await Task.sleep(for: Self.armDelay)
            guard !Task.isCancelled else { return }
            m.arm(key)
        }
    }
    var header: some View {
        HStack(spacing: 8) {
            Image(systemName: "hand.raised.fill").foregroundStyle(Color(uiColor: Hue.request)).accessibilityHidden(true)
            ViewThatFits(in: .horizontal) {
                Text(count > 1 ? "Request \(position + 1) of \(count)" : "Permission request").fixedSize()
                Text(count > 1 ? "\(position + 1) / \(count)" : "Request").minimumScaleFactor(0.7).lineLimit(1)
            }
            .font(.subheadline.weight(.semibold))
            Spacer(minLength: 4)
            if count > 1 {
                // Moves the bar to the next waiting request (wrapping). It answers nothing; the new request starts
                // disarmed with its own pause and announcement (review note 22807).
                // Named in text where it fits ("Next →", then "Next"); the icon alone only when space is tight.
                Button { m.selectNextRequest() } label: {
                    ViewThatFits(in: .horizontal) {
                        Label("Next", systemImage: "arrow.forward").labelStyle(.titleAndIcon).fixedSize()
                            .padding(.horizontal, 14).frame(minWidth: 44, minHeight: 44)
                            .background(Color(uiColor: .tertiarySystemFill), in: Capsule())
                        Text("Next").fixedSize()
                            .padding(.horizontal, 14).frame(minWidth: 44, minHeight: 44)
                            .background(Color(uiColor: .tertiarySystemFill), in: Capsule())
                        Image(systemName: "arrow.forward").frame(width: 44, height: 44)
                            .background(Color(uiColor: .tertiarySystemFill), in: Circle())
                    }
                    .font(.subheadline.weight(.semibold)).foregroundStyle(.primary)
                    .contentShape(Capsule())
                }
                .accessibilityIdentifier("answer.next")
                .buttonStyle(.plain)
                .accessibilityLabel("Next request")
                .accessibilityValue("Request \(position + 1) of \(count)")
                .accessibilityHint("Answers nothing; shows the next waiting request here")
            }
            Button { m.stop() } label: {
                Image(systemName: "stop.fill").font(.system(size: 15, weight: .bold)).foregroundStyle(.primary)
                    .frame(width: 44, height: 44)
                    .background(Color(uiColor: .tertiarySystemFill), in: Circle())
                    .contentShape(Circle())
            }
            .buttonStyle(.plain)
            .keyboardShortcut(".", modifiers: .command)
            .accessibilityLabel("Stop")
        }
    }
    var details: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(request.title).font(.body.weight(.semibold)).fixedSize(horizontal: false, vertical: true)
            // The whole command, shown only here while the bar answers (the card defers to it): it scrolls sideways and
            // is never cut (story 011, decision 013), and the bar is on screen however the transcript is scrolled.
            ScrollBox(corner: 12) { Text(request.detail).font(.system(.footnote, design: .monospaced)).fixedSize() }
                .accessibilityLabel("Command: \(request.detail)")
            // One row when the options fit; otherwise one per row with labels wrapping. A long label is never cut.
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 8) { buttons(request.options) }
                VStack(spacing: 8) { buttons(request.options, wrap: true) }
            }
            .disabled(!armed)
        }
    }
    @ViewBuilder func buttons(_ options: [PermissionOption], wrap: Bool = false) -> some View {
        ForEach(options, id: \.id) { o in
            let b = Button { _ = m.answer(o.id, key: key) } label: {
                Group {
                    if wrap { Text(o.label).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true) }
                    else { Text(o.label).lineLimit(1).fixedSize() }
                }
                .font(.subheadline.weight(.semibold)).frame(maxWidth: .infinity)
                .foregroundStyle(o.id == filled ? Color(uiColor: .systemBackground) : Color.primary)
            }
            .controlSize(.large)
            .accessibilityHint(o.persistent ? "Also applies to later requests" : "")
            if o.id == filled { b.buttonStyle(.borderedProminent) } else { b.buttonStyle(.bordered) }
        }
    }
}

struct InfoPanel: View {
    var symbol: String; var title: String; var text: String
    /// Shown only while the agent still waits (`stopInMenu`): where Stop went.
    var stopHint: Bool = false
    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: symbol).font(.title3).foregroundStyle(Color.sub)
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.subheadline.weight(.semibold))
                Text(text).font(.subheadline).foregroundStyle(Color.sub).fixedSize(horizontal: false, vertical: true)
                if stopHint { StopHint() }
            }
            Spacer(minLength: 0)
        }
        .padding(16)
        .glassEffect(.regular, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
        .accessibilityElement(children: .combine)
    }
}

/// While Docker or a removed agent takes the bar and the agent still waits: Stop is in the chat's menu.
struct StopHint: View {
    var body: some View {
        Label("The agent is still waiting. Stop it from the ••• menu (⌘.).", systemImage: "stop.circle")
            .font(.footnote).foregroundStyle(Color.sub).fixedSize(horizontal: false, vertical: true)
            .accessibilityIdentifier("stop.hint")
    }
}

/// Docker is down: the transcript stays readable and the composer becomes what to do about it (story 017).
struct DockerPanel: View {
    @EnvironmentObject var m: Model
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: "shippingbox").font(.title3).foregroundStyle(Color(uiColor: Hue.request))
                VStack(alignment: .leading, spacing: 3) {
                    Text("Docker Isn’t Running").font(.subheadline.weight(.semibold))
                    Text("Start Docker, or give another Docker address, then try again.").font(.subheadline).foregroundStyle(Color.sub)
                        .fixedSize(horizontal: false, vertical: true)
                    if m.stopInMenu { StopHint() }
                }
            }
            HStack(spacing: 8) {
                TextField("Docker address (optional)", text: $m.dockerAddress)
                    .textInputAutocapitalization(.never).autocorrectionDisabled()
                    .padding(.horizontal, 14).padding(.vertical, 11)
                    .background(Color(uiColor: .tertiarySystemFill), in: Capsule())
                Button { m.dockerUp = m.dockerAddress.isEmpty ? m.dockerUp : true } label: { Text("Try Again").foregroundStyle(Color(uiColor: .systemBackground)) }
                    .buttonStyle(.borderedProminent).buttonBorderShape(.capsule).controlSize(.large)   // flat inside the panel's glass
            }
        }
        .padding(14)
        .glassEffect(.regular, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
    }
}

/// Fleet: the selected registration, on the reading ground where a chat would be. It says what is registered; the
/// bar under it says why chat is unavailable. Content, not glass; Edit is a flat button (decision 015).
struct FleetDetail: View {
    @EnvironmentObject var m: Model
    var agent: Agent
    var body: some View {
        VStack(spacing: 18) {
            VStack(spacing: 8) {
                AgentTile(agent: agent, size: 64)
                Text(agent.name).font(.title3.weight(.semibold)).multilineTextAlignment(.center).lineLimit(2)
                    .accessibilityAddTraits(.isHeader).accessibilityIdentifier("fleet.detail.title")
                Text("Remote agent").font(.subheadline).foregroundStyle(Color.sub)
            }
            VStack(alignment: .leading, spacing: 12) {
                value("Address", agent.url).accessibilityIdentifier("fleet.detail.address")
                value("Work folder", agent.folder).accessibilityIdentifier("fleet.detail.folder")
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(uiColor: .secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            Button("Edit Agent…") { m.startEdit(agent.id) }
                .buttonStyle(.bordered).buttonBorderShape(.capsule)
                .accessibilityIdentifier("fleet.detail.edit")
        }
        .padding(.horizontal, 16)
        .frame(maxWidth: 480)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("fleet.detail")
    }
    /// Label above value. A usual address or folder wraps whole (anywhere, decision 013); a pathological one is cut in
    /// the middle after four lines, with the whole value read by VoiceOver and shown in Edit Agent….
    func value(_ label: String, _ v: String) -> some View {
        let long = v.count > fleetCardValueLimit
        return VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.subheadline).foregroundStyle(Color.sub)
            Text(v).font(.subheadline.monospaced()).lineLimit(long ? 4 : nil).truncationMode(.middle)
                .fixedSize(horizontal: false, vertical: !long).textSelection(.enabled)
            if long { Text("The whole value is in Edit Agent…").font(.footnote).foregroundStyle(Color.sub) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label).accessibilityValue(v)
    }
}

/// Fleet: the composer, shown but disabled, with the reason beside it in the same glass panel (story 020). One glass
/// shape; the field and Send inside it are flat, and neither takes input.
struct FleetComposer: View {
    @EnvironmentObject var m: Model
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: "bubble.left.and.exclamationmark.bubble.right").font(.title3).foregroundStyle(Color.sub)
                VStack(alignment: .leading, spacing: 3) {
                    Text("Chat Isn’t Available").font(.subheadline.weight(.semibold))
                    Text(fleetChatReason).font(.subheadline).foregroundStyle(Color.sub).fixedSize(horizontal: false, vertical: true)
                }
            }
            .accessibilityElement(children: .combine)
            .accessibilityIdentifier("fleet.reason")
            HStack(spacing: 8) {
                Text(composerPlaceholder(agent: m.current?.name ?? "", answering: false))
                    .foregroundStyle(.tertiary).lineLimit(1)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                    .padding(.horizontal, 14)
                    .background(Color(uiColor: .tertiarySystemFill), in: Capsule())
                    .accessibilityLabel("Message, unavailable")
                    .accessibilityHint(fleetChatReason)
                    .accessibilityAddTraits(.isStaticText)
                    .accessibilityIdentifier("fleet.composer.field")
                Button {} label: { Image(systemName: "arrow.up").font(.system(size: 18, weight: .bold)).frame(width: 44, height: 44) }
                    .buttonStyle(.bordered).buttonBorderShape(.circle).disabled(true)
                    .accessibilityLabel("Send").accessibilityIdentifier("fleet.composer.send")
            }
        }
        .padding(14)
        .glassEffect(.regular, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
    }
}
