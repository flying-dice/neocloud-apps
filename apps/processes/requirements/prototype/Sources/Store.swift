// The window's state: what is read, what is open, how it is ordered and refreshed. No SwiftUI.
import Foundation
import Observation

/// The places (the first column on iPad, the first page on iPhone).
enum Place: String, Hashable, CaseIterable {
    case processes, machine
    var title: String { self == .processes ? "All Processes" : "This Machine" }
    var symbol: String { self == .processes ? "list.bullet" : "server.rack" }
}

/// Where the readings stand (stories 001, 013 and 017).
enum Phase: Equatable {
    /// Before the first reading.
    case loading
    case ready
    /// No reading has ever succeeded.
    case unreachable
}

@Observable
final class Store {
    var processes: [Proc] = Sample.processes
    var machine: Machine = Sample.machine
    var phase: Phase = .ready
    /// The last reading failed: the previous one is still shown (story 013).
    var stale = false
    var lastReading = Date()

    var place: Place? = .processes
    /// The open program's identity (one per window, story 009).
    var selection: String?
    var part: Part?

    /// The search typed on the programs' page (story 002).
    var query = ""
    var sort: SortKey = .cpu
    var interval: Interval = .two

    /// What the last ending did, for the program it was asked of, said where it was asked (stories 007 and 008).
    var results: [String: String] = [:]
    /// An ending waiting for the person's answer (stories 007 and 008).
    var confirming: Ending?
    /// Choices the node has let go of (story 009).
    var released: Set<String> = []
    /// Open the program with its endings scrolled into view (launch states about ending).
    var revealEndings = false

    func proc(_ id: String?) -> Proc? { id.flatMap { id in processes.first { $0.id == id } } }
    func proc(pid: Int?) -> Proc? { pid.flatMap { pid in processes.first { $0.pid == pid } } }

    /// Why the open program can't be ended now, if it can't.
    func refusal(_ proc: Proc) -> Refusal? {
        if proc.hasQuit { return .quit }
        if stale { return .stale }
        if released.contains(proc.id) { return .released }
        return proc.refusal
    }

    func end(_ proc: Proc, _ ending: Ending) {
        results[proc.id] = Rules.result(ending, proc)
        if ending == .force, let index = processes.firstIndex(where: { $0.id == proc.id }) {
            processes[index].hasQuit = true
            processes[index].cpu = 0
        }
    }

    /// A failed reading keeps the last one (story 013); Try Again reads again.
    func tryAgain() {
        stale = false
        if phase == .unreachable { phase = .ready }
        lastReading = Date()
    }
}
