import Foundation

// Use with Store.swift on macOS. No UI or provider connection.
@main @MainActor
struct Checks {
    static func main() async throws {
        func make(_ flags: String...) -> Store {
            Store(options: LaunchOptions(["study"] + flags))
        }
        var failures = 0
        func check(_ result: Bool, _ name: String) {
            print(result ? "PASS" : "FAIL", name)
            if !result { failures += 1 }
        }
        let stock = make()
        stock.beginAdd()
        check(stock.sites.isEmpty && !stock.showingAdd, "Stock is read-only")
        let publish = make("-alpha")
        publish.query = "SRV/at"
        check(publish.filtered == [Store.atlas], "Folder search")
        publish.beginAdd()
        let forty = String(repeating: "😀", count: 40)
        publish.draft = Draft(name: forty + forty + "👩🏿‍💻", folder: "/srv/demo", port: "8811")
        let original = publish.draft
        publish.submitAdd()
        check(publish.draft == original && publish.addErrorField == .name && !publish.isSubmitting, "Refuse 81 graphemes intact")
        publish.draft.name.removeLast()
        publish.submitAdd()
        publish.submitAdd()
        try await Task.sleep(for: .seconds(1))
        check(publish.sites.count == 3 && publish.site(publish.selection)?.name == forty + forty, "80 graphemes and repeat submit")
        check(publish.query.isEmpty, "Clear filter after publish")
        let retry = make("-alpha")
        retry.failNextRefresh = true
        await retry.refreshNow()
        check(retry.sites.count == 2 && retry.refreshError != nil && !retry.canAdd, "Stale list blocks writes")
        retry.failNextRefresh = false
        await retry.refreshNow()
        check(retry.refreshError == nil && retry.canAdd, "Retry restores access")
        for early in [true, false] {
            let reselect = make("-alpha")
            reselect.selection = Store.garden.id
            reselect.simulateExternalChange()
            reselect.refresh()
            try await Task.sleep(for: .milliseconds(early ? 150 : 1150))
            reselect.selection = Store.atlas.id
            try await Task.sleep(for: .seconds(1))
            check(reselect.selection == Store.atlas.id && reselect.site(Store.garden.id) == nil,
                  "Select before refresh completes = \(early)")
        }
        let absent = make("-alpha")
        absent.simulateExternalChange()
        absent.refresh()
        try await Task.sleep(for: .milliseconds(150))
        absent.selection = Store.garden.id
        absent.path = [.area(.sites), .site(Store.garden.id)]
        try await Task.sleep(for: .seconds(1))
        check(absent.selection == nil && !absent.path.contains(.site(Store.garden.id)), "Evict deleted selection made during refresh")
        let busy = make("-alpha")
        busy.area = .settings
        busy.beginAdd()
        busy.draft = Draft(name: "A Test", folder: "/srv/demo", port: "8811")
        busy.submitAdd()
        busy.switchProvider()
        try await Task.sleep(for: .seconds(1))
        check(busy.provider == .alpha && busy.sites.count == 3 && busy.site(busy.selection)?.name == "A Test",
              "Block provider switch during submission and finish on Alpha")
        check(busy.area == .sites && busy.path.last == busy.selection.map(Route.site), "Show published site from Settings")
        let removal = make("-alpha")
        removal.remove(Store.atlas)
        removal.remove(Store.garden)
        removal.selection = Store.garden.id
        try await Task.sleep(for: .seconds(1))
        check(removal.sites == [Store.garden] && removal.selection == Store.garden.id, "Remove keeps newer choice and ignores second tap")
        removal.query = "Garden"
        removal.switchProvider()
        removal.switchProvider()
        check(removal.query.isEmpty && removal.filtered == removal.sites, "Provider switch resets old filter")
        if failures > 0 { exit(1) }
    }
}
