// This Machine: the summary of its load (story 011), each part opening its detail (story 012). As Settings: grouped
// rows, each part with its white-on-colour tile, its figure in grey and how full it is; its detail as read-only values.
import SwiftUI

struct MachineView: View {
    @Environment(Store.self) private var store
    @Environment(\.wide) private var wide

    var body: some View {
        @Bindable var store = store
        let machine = store.machine
        List(selection: $store.part) {
            if store.stale && store.phase == .ready {
                Section { FailedReadingNotice() }
            }
            if store.phase == .ready {
                Section {
                    ForEach([Part.processor, .load, .memory, .swap, .disks, .network]) { part in
                        PartRow(part: part, summary: Summary(part, machine), chevron: !wide).tag(part)
                    }
                } footer: {
                    if machine.cores == nil { Text("CPU needs two readings. It appears after the next refresh.") }
                }
                Section {
                    PartRow(part: .about, summary: Summary(.about, machine), chevron: !wide).tag(Part.about)
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay {
            switch store.phase {
            case .loading: ProgressView("Reading the Machine…")
            case .unreachable: ReadingsUnavailable()
            case .ready: EmptyView()
            }
        }
        .navigationTitle(Place.machine.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) { MoreMenu() }
        }
    }
}

/// A part's figure for the summary, and how full it is (nil: no bar).
struct Summary {
    var value: String
    var fraction: Double?
    /// A second line in grey, for a figure too long for the trailing edge.
    var detail: String?

    init(_ part: Part, _ m: Machine) {
        func of(_ used: Int64?, _ total: Int64?) -> (String, Double?) {
            guard let used, let total, total > 0 else { return ("Not reported", nil) }
            return ("\(Rules.bytes(used)) of \(Rules.bytes(total))", Double(used) / Double(total))
        }
        switch part {
        case .processor:
            (value, fraction) = m.cpu.map { (Rules.percent($0), $0 / 100) } ?? ("Needs two readings", nil)
        case .load:
            value = m.load.map { String(format: "%.2f", $0[0]) } ?? "Not reported"
        case .memory:
            (value, fraction) = of(m.memoryTotal - m.memoryAvailable, m.memoryTotal)
        case .swap:
            (value, fraction) = of(m.swapUsed, m.swapTotal)
        case .disks:
            (value, fraction) = of(m.diskUsed, m.diskTotal)
        case .network:
            // Two rates: too long for the trailing edge, so they are the row's second line.
            if let received = m.received, let sent = m.sent {
                value = ""; detail = "\(Rules.rate(received)) received · \(Rules.rate(sent)) sent"
            } else {
                value = "Not measured yet"
            }
        case .about:
            value = m.name
        }
    }
}

/// A part: its tile, its name with its figure in grey at the trailing edge, and a bar for how full it is beneath.
struct PartRow: View {
    let part: Part
    let summary: Summary
    var chevron = true

    var body: some View {
        HStack(spacing: 12) {
            Tile(symbol: part.symbol, color: part.color)
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 8) {
                    Text(part.title).lineLimit(1)
                    Spacer(minLength: 8)
                    if !summary.value.isEmpty {
                        Text(summary.value).foregroundStyle(.secondary).monospacedDigit().lineLimit(1)
                    }
                }
                if let detail = summary.detail {
                    Text(detail).font(.subheadline).foregroundStyle(.secondary).monospacedDigit()
                }
                if let fraction = summary.fraction {
                    ProgressView(value: min(max(fraction, 0), 1)).tint(part.color)
                        .accessibilityLabel(part.title)
                }
            }
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    .accessibilityHidden(true)
            }
        }
        .padding(.vertical, summary.fraction == nil && summary.detail == nil ? 0 : 4)
    }
}

/// Settings' icon: a symbol in white on a rounded square of its colour.
struct Tile: View {
    let symbol: String
    let color: Color
    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: 15, weight: .medium))
            .foregroundStyle(.white)
            .frame(width: 29, height: 29)
            .background(color, in: RoundedRectangle(cornerRadius: 7, style: .continuous))
            .accessibilityHidden(true)
    }
}

extension Part {
    var color: Color {
        switch self {
        case .processor: .blue
        case .load: .green
        case .memory: .purple
        case .swap: .orange
        case .disks: .indigo
        case .network: .teal
        case .about: .gray
        }
    }
}

/// One part, close up (story 012): read-only values, a footer saying what they cover.
struct PartDetailView: View {
    @Environment(Store.self) private var store
    @Environment(\.wide) private var wide
    @Environment(\.expansion) private var expansion
    let part: Part

    var body: some View {
        let m = store.machine
        List {
            switch part {
            case .processor:
                if let cores = m.cores, let cpu = m.cpu {
                    Section { LabeledContent("All Cores", value: Rules.percent(cpu)) }
                    Section {
                        ForEach(Array(cores.enumerated()), id: \.offset) { index, load in
                            UsageRow(title: "Core \(index + 1)", value: Rules.percent(load), fraction: load / 100, color: part.color)
                        }
                    } header: { Text("Cores") } footer: { Text("A share of each core, measured since the last reading.") }
                } else {
                    Section { Text("CPU needs two readings. It appears after the next refresh.").foregroundStyle(.secondary) }
                }
            case .load:
                if let load = m.load {
                    Section {
                        LabeledContent("1 Minute", value: String(format: "%.2f", load[0]))
                        LabeledContent("5 Minutes", value: String(format: "%.2f", load[1]))
                        LabeledContent("15 Minutes", value: String(format: "%.2f", load[2]))
                    } footer: {
                        Text("How many programs were running or waiting for a processor, on average. This machine has \(m.cores?.count ?? 8) processors.")
                    }
                } else {
                    notReported
                }
            case .memory:
                amounts(used: m.memoryTotal - m.memoryAvailable, total: m.memoryTotal, footer: nil)
            case .swap:
                amounts(used: m.swapUsed, total: m.swapTotal, footer: "Memory the machine has moved to disk to make room.")
            case .disks:
                amounts(used: m.diskUsed, total: m.diskTotal, footer: "Across all disks.")
            case .network:
                Section {
                    LabeledContent("Received", value: m.received.map(Rules.rate) ?? "Not measured yet")
                    LabeledContent("Sent", value: m.sent.map(Rules.rate) ?? "Not measured yet")
                } footer: { Text("Per second, across all network interfaces.") }
            case .about:
                Section {
                    LabeledContent("Name", value: m.name)
                    LabeledContent("System", value: m.system)
                    LabeledContent("Kernel", value: m.kernel)
                    LabeledContent("Architecture", value: m.architecture)
                    LabeledContent("Processors", value: "\(m.cores?.count ?? 8)")
                    LabeledContent("Uptime", value: Rules.duration(m.uptime))
                    LabeledContent("Processes", value: "\(store.processes.count)")
                }
                Section {
                    ForEach(Ending.allCases, id: \.self) { ending in
                        LabeledContent(ending.title, value: m.endings.contains(ending) ? "Offered" : "Not Offered")
                    }
                } header: { Text("Ways to End a Program") }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(part.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if wide { ExpandButton(expansion: expansion) }
        }
    }

    private var notReported: some View {
        Section { Text("This machine didn’t report any.").foregroundStyle(.secondary) }
    }

    @ViewBuilder private func amounts(used: Int64?, total: Int64?, footer: String?) -> some View {
        if let used, let total, total > 0 {
            Section {
                UsageRow(title: "In Use", value: "\(Int((Double(used) / Double(total) * 100).rounded()))%", fraction: Double(used) / Double(total), color: part.color)
                LabeledContent("Used", value: Rules.bytes(used))
                LabeledContent("Free", value: Rules.bytes(total - used))
                LabeledContent("Total", value: Rules.bytes(total))
            } footer: {
                if let footer { Text(footer) }
            }
        } else {
            notReported
        }
    }
}

/// A figure with its bar beneath, as Settings' storage bar.
struct UsageRow: View {
    let title: String
    let value: String
    let fraction: Double
    let color: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            LabeledContent(title, value: value)
            ProgressView(value: min(max(fraction, 0), 1)).tint(color).accessibilityLabel(title)
        }
        .padding(.vertical, 4)
    }
}
