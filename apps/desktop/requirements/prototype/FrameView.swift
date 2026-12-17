import SwiftUI

/// Where a frame is shown: edge to edge on a phone, or under the shell's title bar in a tablet window.
enum FrameContext { case phone, window }

/// Stands in for an app's iframe. Its editable state lives in the Desktop snapshot, so it survives Home,
/// rotation, reselection and relaunch; only Reload resets it. `loads` shows the iframe was not reloaded.
struct FrameView: View {
    @Environment(Desktop.self) private var desktop
    let appID: String
    let loads: Int
    let context: FrameContext

    var body: some View {
        let app = desktop.app(appID)
        let state = desktop.frame(appID)
        Group {
            if app?.frame == .legacy {
                LegacyFrame(appID: appID, title: app?.title ?? "", state: state, loads: loads, context: context)
            } else {
                VersionedFrame(appID: appID, title: app?.title ?? "", state: state, loads: loads, context: context)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("frame.\(appID)")
    }
}

/// A participating app. On a phone its bar is the shared frame: it reaches under the status bar, the shell's
/// dots sit at the bar's top above a lowered title (portrait) or in its centre slot (landscape, title leading),
/// and its action keeps the trailing place. In a tablet window the shell's title bar carries the title and the action instead.
private struct VersionedFrame: View {
    @Environment(\.verticalSizeClass) private var vertical
    let appID: String
    let title: String
    @Binding var state: FrameState
    let loads: Int
    let context: FrameContext

    var body: some View {
        VStack(spacing: 0) {
            if context == .phone {
                let landscape = vertical == .compact
                HStack(spacing: 0) {
                    if landscape {
                        // Two equal halves around an 88 pt centre slot that belongs to the dots.
                        Text(title).font(.headline).lineLimit(1)
                            .frame(maxWidth: .infinity, alignment: .leading).padding(.leading, 8)
                            .accessibilityAddTraits(.isHeader)
                        Color.clear.frame(width: 88)
                        HStack { Spacer(minLength: 0); AppInfoButton(appID: appID) }.frame(maxWidth: .infinity)
                    } else {
                        Color.clear.frame(width: 44)
                        // Lowered within the 44 pt bar so the shell's dots fit above it without a new row.
                        Text(title).font(.headline).lineLimit(1).frame(maxWidth: .infinity)
                            .padding(.top, 14)
                            .accessibilityAddTraits(.isHeader)
                        AppInfoButton(appID: appID)
                    }
                }
                .padding(.horizontal, 8)
                .frame(height: 44)
                .background(Color(.secondarySystemBackground).ignoresSafeArea(edges: [.top, .horizontal]))
                Divider()
            }
            content.frame(maxWidth: .infinity, maxHeight: .infinity)
            LoadsFooter(appID: appID, loads: loads)
        }
        .background(Color(.systemBackground).ignoresSafeArea(edges: context == .phone ? .all : []))
    }

    @ViewBuilder private var content: some View {
        if appID == "calculator" {
            CalculatorBody(display: $state.calculator)
        } else {
            TextEditor(text: $state.draft)
                .font(.body)
                .padding(12)
                .overlay(alignment: .topLeading) {
                    if state.draft.isEmpty {
                        Text("Start writing…").foregroundStyle(.secondary)
                            .padding(.horizontal, 17).padding(.vertical, 20)
                            .allowsHitTesting(false).accessibilityHidden(true)
                    }
                }
                .accessibilityLabel("\(title) draft")
                .accessibilityIdentifier("frame.\(appID).draft")
        }
    }
}

/// An older app with its own bar, title and app menu; the shell's window menu stays separate from it.
private struct LegacyFrame: View {
    let appID: String
    let title: String
    @Binding var state: FrameState
    let loads: Int
    let context: FrameContext
    @State private var showDone = false

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text(title).font(.title3.bold()).accessibilityAddTraits(.isHeader)
                Spacer()
                Menu {
                    Toggle("Show Done", isOn: $showDone)
                } label: {
                    Image(systemName: "line.3.horizontal")
                        .frame(width: 44, height: 44)
                        .contentShape(.rect)
                }
                .accessibilityLabel("\(title) menu")
                .accessibilityIdentifier("frame.\(appID).appmenu")
            }
            .padding(.horizontal, 16)
            .frame(height: 44)
            .background(Color(.systemGray5).ignoresSafeArea(edges: context == .phone ? [.top, .horizontal] : []))
            List {
                TextField("New task", text: $state.draft)
                    .accessibilityIdentifier("frame.\(appID).draft")
                ForEach(["Review baseline", "Snap two windows", "Check legacy frame"], id: \.self) {
                    Label($0, systemImage: "circle")
                }
                if showDone {
                    Label("Read the requirements", systemImage: "checkmark.circle.fill")
                        .foregroundStyle(.secondary)
                        .accessibilityIdentifier("frame.\(appID).done")
                }
            }
            .listStyle(.plain)
            LoadsFooter(appID: appID, loads: loads)
        }
        .background(Color(.systemBackground).ignoresSafeArea(edges: context == .phone ? .all : []))
    }
}

/// The sample app action: a working Info sheet in place of a dead control.
struct AppInfoButton: View {
    @Environment(Desktop.self) private var desktop
    let appID: String
    @State private var showing = false

    var body: some View {
        Button("About", systemImage: "info.circle") { showing = true }
            .labelStyle(.iconOnly)
            .frame(width: 44, height: 44)
            .contentShape(.rect)
            .accessibilityIdentifier("frame.\(appID).info")
            .sheet(isPresented: $showing) {
                let app = desktop.app(appID)
                NavigationStack {
                    List {
                        Section { Text(app?.detail ?? "") }
                        Section {
                            LabeledContent("Loads", value: "\(desktop.snapshot.windows.first { $0.appID == appID }?.loads ?? 0)")
                        }
                    }
                    .navigationTitle(app?.title ?? "")
                    .navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Done") { showing = false }.accessibilityIdentifier("info.done")
                        }
                    }
                }
                .presentationDetents([.medium, .large])
            }
    }
}

private struct LoadsFooter: View {
    let appID: String
    let loads: Int
    var body: some View {
        Text(loads == 1 ? "Loaded once" : "Loaded \(loads) times")
            .font(.footnote).foregroundStyle(.secondary)
            .frame(maxWidth: .infinity).padding(.vertical, 6)
            .accessibilityIdentifier("frame.\(appID).loads")
    }
}

/// Keypad that scrolls when a quarter window or phone landscape is too short; every key is at least 44 pt.
private struct CalculatorBody: View {
    @Binding var display: String
    private let keys = [["7", "8", "9", "×"], ["4", "5", "6", "−"], ["1", "2", "3", "+"], ["C", "0", "=", ""]]

    var body: some View {
        ScrollView {
            VStack(spacing: 10) {
                Text(display).font(.system(size: 48, weight: .light)).monospacedDigit()
                    .lineLimit(1).minimumScaleFactor(0.3)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .accessibilityIdentifier("frame.calculator.display")
                Grid(horizontalSpacing: 10, verticalSpacing: 10) {
                    ForEach(keys, id: \.self) { row in
                        GridRow {
                            ForEach(row, id: \.self) { k in
                                if k.isEmpty {
                                    Color.clear.frame(height: 48)
                                } else {
                                    Button { display = Calc.press(k, on: display) } label: {
                                        Text(k).font(.title2)
                                            .frame(maxWidth: .infinity, minHeight: 48)
                                            .background(Color(.tertiarySystemFill), in: .capsule)
                                            .contentShape(.capsule)
                                    }
                                    .buttonStyle(.plain)
                                    .accessibilityIdentifier("frame.calculator.key.\(k)")
                                }
                            }
                        }
                    }
                }
            }
            .padding(16)
            .frame(maxWidth: 420)
            .frame(maxWidth: .infinity)
        }
        .scrollBounceBehavior(.basedOnSize)
    }
}
