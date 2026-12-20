// `-selftest`: every story's rules, run on the model with no window. Prints PASS or FAIL per criterion, then exits
// with the number of failures.
import Foundation

enum SelfTest {
    static func run() -> Never {
        var failures = 0
        func check(_ name: String, _ ok: Bool) { print((ok ? "PASS " : "FAIL ") + name); if !ok { failures += 1 } }

        var s = Store()
        // 001 Browse services
        let names = s.sorted.map(\.label)
        check("001 natural name order: worker2 before worker10", names.firstIndex(of: "worker2")! < names.firstIndex(of: "worker10")!)
        check("001 every service is listed, unreadable ones too", s.visible.count == sample.count)
        check("001 summary counts starting as running", s.summary == "6 running of 13")
        // 002 Narrow by state
        check("002 Running includes starting", s.count(.running) == 6 && Filter.running.matches(sample.first { $0.label == "redis" }!))
        check("002 paused, stopping and unknown are under All Services only",
              ["print-spooler", "docker-helper", "unreadable-unit"].allSatisfy { l in
                  Filter.allCases.filter { $0 != .all && $0 != .auto }.allSatisfy { !$0.matches(s.service(l)!) } })
        check("002 Start Automatically lists only those that say so", !Filter.auto.matches(s.service("legacy-vpn")!) && s.count(.auto) == 9)
        s.choose("cron-reports"); s.choose(filter: .running)
        check("002 a filter that hides the open service closes it", s.selection == nil)
        check("002 counts match each filter's list", Filter.allCases.allSatisfy { f in s.choose(filter: f); return s.visible.count == s.count(f) })
        // 003 Find a service
        s = Store(); s.search("CACHE")
        check("003 search matches the description, ignoring case", s.visible.map(\.label) == ["redis"])
        s.search("   ")
        check("003 only spaces brings back the whole list", s.visible.count == sample.count)
        s.choose(filter: .running); s.search("worker")
        check("003 search narrows the current filter and never changes counts", s.visible.count == 2 && s.count(.running) == 6)
        // 005 Start, stop and restart
        s = Store(); s.choose("nginx"); s.act(.stopping, on: "nginx", answer: 0)
        check("005 stop changes only that service", s.service("nginx")!.state == .stopped && s.service("postgres")!.state == .running)
        s.choose(filter: .running); s.choose("postgres"); s.choose("nginx")
        s.act(.starting, on: "nginx", answer: 0)
        check("005 start brings it back", s.service("nginx")!.state == .running)
        s.act(.starting, on: "backup-sync", answer: 0)
        check("005 a service that can't start ends Failed and says so", s.service("backup-sync")!.state == .failed && s.refusal?.title == "Didn’t Work")
        // 006 Settings
        s = Store(); s.setStartsAutomatically(false, for: "nginx")
        check("006 changing one setting changes only it", s.service("nginx")!.startsAutomatically == .value(false) && s.service("nginx")!.restart == .value(.onFailure))
        let long = String(repeating: "x", count: 1001)
        check("006 a description over 1,000 characters is refused", !s.setDescription(long, for: "nginx") && s.service("nginx")!.description == .value("Web server and reverse proxy"))
        // 004 / 011 decision: the open service stays listed after a change
        s = Store(); s.choose(filter: .running); s.choose("nginx"); s.act(.stopping, on: "nginx", answer: 0)
        check("004 the open service stays listed after a change", s.visible.contains { $0.label == "nginx" } && s.count(.running) == 5)
        s.choose("postgres")
        check("004 it leaves once another service is chosen", !s.visible.contains { $0.label == "nginx" })
        // 007 Register
        s = Store()
        var d = Draft(); check("007 Add waits for a name and a program", !d.ready)
        d.name = "report mailer"; check("007 names are checked", d.problem(taken: s.taken, keepsDelay: true)?.0 == .name)
        d.name = "NGINX"; check("007 a name in use is refused", d.problem(taken: s.taken, keepsDelay: true)?.1.contains("there already") == true)
        d.name = "report-mailer"; d.program = "run.sh"; check("007 the program needs a full path", d.problem(taken: s.taken, keepsDelay: true)?.0 == .program)
        d.program = "/opt/reports/mail"; d.delay = "90000"; check("007 the delay is 0 to 86,400 seconds", d.problem(taken: s.taken, keepsDelay: true)?.0 == .delay)
        check("007 a delay the manager doesn't keep is ignored", d.problem(taken: s.taken, keepsDelay: false) == nil)
        d.delay = "5"; d.environment = "=x"; check("007 environment lines are NAME=value", d.problem(taken: s.taken, keepsDelay: true)?.0 == .environment)
        d.environment = "MAIL_HOST=smtp.local"
        s.choose(filter: .failed); s.search("zzz")
        check("007 a new service is registered stopped and opened", s.register(d) && s.service("report-mailer")?.state == .stopped && s.selection == "report-mailer")
        check("007 the filter and search that hid it are cleared", s.filter == .all && s.query.isEmpty)
        check("007 environment keeps names only", s.service("report-mailer")?.environment == ["MAIL_HOST"])
        // 008 Discard
        check("008 an untouched form has nothing to lose", !Draft().touched && d.touched)
        // 009 Unregister
        check("009 unregister removes it and closes it", s.unregister("report-mailer") && s.service("report-mailer") == nil && s.selection == nil)
        // 010 Refusals
        s = Store(); s.refuses = true; s.act(.stopping, on: "nginx", answer: 0)
        check("010 a refused change leaves the service as it was", s.service("nginx")!.state == .running && s.refusal == .notAllowed)
        check("010 a refusal says rights aren't raised", Refusal.notAllowed.message.contains("doesn’t raise"))
        check("010 a refused unregister keeps the service", !s.unregister("nginx") && s.service("nginx") != nil)
        // 011 Changes made elsewhere
        s = Store(); s.choose("nginx"); s.reload(sample.filter { $0.label != "nginx" })
        check("011 the open service removed elsewhere is reported, not recreated", s.removed == "nginx" && s.service("nginx") == nil)
        s = Store(); s.refreshFailed(at: Date())
        check("011 a failed refresh keeps the last readings, marked stale", s.staleSince != nil && s.services.count == sample.count)
        // 015 A manager that only reports
        s = Store(); s.manager.changes = false; s.act(.stopping, on: "nginx", answer: 0)
        check("015 a read-only manager changes nothing", s.service("nginx")!.state == .running && !s.register(d) && !s.unregister("nginx"))

        print(failures == 0 ? "All passed" : "\(failures) failed")
        exit(Int32(failures))
    }
}
