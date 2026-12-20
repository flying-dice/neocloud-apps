import SwiftUI

struct MachineView: View {
    var sectionsButton = false
    @Environment(Store.self) private var store

    var body: some View {
        Group {
            switch store.load {
            case .unavailable: Unavailable(kind: .provider)
            case .failed: Unavailable(kind: .failed)
            case .loading: ProgressView("Reading the node…").accessibilityIdentifier("loading")
            case .ready:
                if let m = store.machine { content(m) }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("This Machine")
        .toolbar {
            if sectionsButton { SectionsButton() }
            FixturesButton()
        }
    }

    private func content(_ m: Machine) -> some View {
        let used = Double(m.memTotalKB - m.memAvailKB) / Double(m.memTotalKB)
        return ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if store.stale { StaleBanner() }
                Text(Fixtures.scope).font(.footnote).foregroundStyle(.secondary).accessibilityIdentifier("machine")
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 150), spacing: 12)], spacing: 12) {
                    Gauge(title: "Logical Processors", symbol: "cpu", value: String(m.logical))
                    Gauge(title: "Load, 1 Minute", symbol: "gauge.with.dots.needle.50percent", value: m.load.0.formatted(.number.precision(.fractionLength(2))))
                    Gauge(title: "Memory in Use", symbol: "memorychip", value: used.formatted(.percent.precision(.fractionLength(0))), fraction: used)
                    Gauge(title: "Uptime", symbol: "clock", value: Fmt.uptime(m.uptime))
                }
                Card(title: "Load Average") {
                    Fact(label: "1 Minute", value: m.load.0.formatted(.number.precision(.fractionLength(2))))
                    Fact(label: "5 Minutes", value: m.load.1.formatted(.number.precision(.fractionLength(2))))
                    Fact(label: "15 Minutes", value: m.load.2.formatted(.number.precision(.fractionLength(2))))
                }
                Card(title: "Memory") {
                    Fact(label: "Total", value: Fmt.mem(m.memTotalKB))
                    Fact(label: "Available", value: Fmt.mem(m.memAvailKB))
                    Fact(label: "In Use", value: Fmt.mem(m.memTotalKB - m.memAvailKB))
                }
                Card(title: "System") {
                    Fact(label: "Kernel", value: m.kernel)
                    Fact(label: "Architecture", value: m.arch)
                    Fact(label: "Boot ID", value: m.bootID ?? "Not supplied")
                }
                Card(title: "Not Supplied by This Provider", id: "machine.unavailable") {
                    ForEach(["Processor Utilization", "Swap", "Disks", "Network Rates"], id: \.self) {
                        Fact(label: $0, value: "Unavailable")
                    }
                }
            }
            .padding()
        }
    }
}

private struct Gauge: View {
    let title: String
    let symbol: String
    let value: String
    var fraction: Double?

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label(title, systemImage: symbol).font(.subheadline).foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            Text(value).font(.title2.weight(.semibold)).monospacedDigit()
                .fixedSize(horizontal: false, vertical: true)
            if let fraction { ProgressView(value: fraction).tint(.purple) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16))
        .accessibilityElement(children: .combine)
    }
}
