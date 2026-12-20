// The model's rules, run without a window: `-selftest` prints PASS or FAIL per story criterion and exits.
import Foundation

enum SelfTest {
    static func run() -> Never {
        var failed = 0
        func check(_ name: String, _ ok: Bool) { print((ok ? "PASS " : "FAIL ") + name); if !ok { failed += 1 } }
        let store = Store()

        let names = store.containers(in: .all).map(\.name)
        check("001 natural name order: web-2 before web-10", names.firstIndex(of: "web-2")! < names.firstIndex(of: "web-10")!)
        check("001 five states", Set(store.containers.map(\.state)).count == 5)
        check("001 a stack holds its own", store.containers(in: .stack("notes")).map(\.name) == ["notes-db", "notes-web"])
        check("004 a port published on both reads once", Port(host: 8080, container: 80).text == "8080→80/tcp")
        check("004 an unpublished port", Port(container: 80).text == "80/tcp")
        check("005 a restarting container counts as up", RunState.restarting.isUp)
        store.toggle(7)
        check("005 a refused start stays stopped and says why", store.container(7)?.state == .stopped && store.failure?.title == "Couldn’t Start “object-store”")
        check("006 start order follows dependencies", store.startOrder("notes") == ["notes-db", "notes-web"] && store.startOrder("web") == ["cache", "app-gateway"])
        let stacked = Store()
        for i in stacked.containers.indices where stacked.containers[i].stack == "web" { stacked.containers[i].state = .stopped }
        stacked.refusals["app-gateway"] = Samples.port80InUse
        stacked.startStack("web")
        check("006 a refusal part-way names it, stops there, leaves the rest", stacked.container(named: "cache")?.state == .running
              && stacked.container(named: "app-gateway")?.state == .stopped && stacked.failure?.title == "Couldn’t Start “app-gateway”"
              && stacked.failure?.words == Samples.port80InUse)
        stacked.stopStack("web")
        check("006 stopping takes the stack down", stacked.containers(in: .stack("web")).allSatisfy { !$0.state.isUp })
        store.removeStack("notes")
        check("006 a removed stack leaves, back to all", !store.stacks.contains("notes") && store.place == .all)
        check("009 a free copy name", Rules.copyName(of: "web", taken: ["web", "web-copy", "web-copy-2"]) == "web-copy-3")
        check("011 name rule", Rules.validName("db") && !Rules.validName("-db") && !Rules.validName("d") && !Rules.validName("my db"))
        check("011 image reference", Rules.validReference("postgres:17") && Rules.validReference("registry.node.internal/a/b:1.2") && !Rules.validReference("Postgres:17"))
        check("011 port range", Rules.validPort("1") && Rules.validPort("65535") && !Rules.validPort("0") && !Rules.validPort("70000"))
        check("011 the same host port twice", Rules.clashingPort([("8080", "tcp"), ("8080", "udp"), ("8080", "tcp")]) == 2)
        check("013 a running user blocks removal", store.runningUser(of: Samples.images[1]) == "app-gateway")
        check("013 pruning frees the dangling", store.pruneImages() == 410 && store.dangling.isEmpty)
        check("016 subnet and gateway", Rules.validSubnet("10.20.0.0/16") && !Rules.validSubnet("10.20.0.0")
              && Rules.gateway("10.20.0.1", isInside: "10.20.0.0/16") && !Rules.gateway("10.30.0.1", isInside: "10.20.0.0/16"))
        check("018 addresses", Rules.validAddress("") && Rules.validAddress("tcp://h:2376") && Rules.validAddress("ssh://me@h")
              && Rules.validAddress("unix:///var/run/docker.sock") && !Rules.validAddress("h:2376") && !Rules.validAddress("tcp://"))
        let limited = Store(); limited.allowed = []
        check("025 what isn't shared is said, and not offered", limited.notShared([.control, .logs, .change])
              == "This node’s Docker doesn’t share starting and stopping, logs or changes with Containers."
              && !limited.shares(.images) && !limited.canAdd(to: .all) && limited.canAdd(to: .recipes) && Store().notShared([.control]) == nil)
        print(failed == 0 ? "ALL PASS" : "\(failed) FAILED")
        exit(failed == 0 ? 0 : 1)
    }
}
