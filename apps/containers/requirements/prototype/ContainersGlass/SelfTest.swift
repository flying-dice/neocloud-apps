import Foundation

// MARK: - Release-valid model checks

@MainActor
enum SelfTest {
    static func run() async -> Int32 {
        var failures = 0
        func check(_ name: String, _ ok: Bool) {
            print(ok ? "PASS" : "FAIL", name)
            if !ok { failures += 1 }
        }
        func fast() -> FixtureProvider {
            let p = FixtureProvider(); p.listDelay = .milliseconds(5); p.inspectDelay = .milliseconds(5); return p
        }
        func waitUntil(_ condition: () -> Bool) async -> Bool {
            for _ in 0..<400 {
                if condition() { return true }
                await Task.yield()
                try? await Task.sleep(for: .milliseconds(5))
            }
            return condition()
        }
        func settle() async { for _ in 0..<5 { await Task.yield() }; try? await Task.sleep(for: .milliseconds(40)) }
        let gateway = FixtureProvider.id(named: "app-gateway")
        let long = FixtureProvider.id(named: FixtureProvider.longName)
        let cache = FixtureProvider.id(named: "cache")

        let m = ContainersModel(provider: fast())
        await m.refresh()
        m.setQuery("CADDY"); check("search by image", m.filtered.map(\.id) == [gateway])
        m.setQuery("REGISTRY.NODE"); check("search by registry image", m.filtered.map(\.id) == [long])
        m.setQuery("Notes"); check("search by name", m.filtered.map(\.name) == ["notes-db"])
        m.setQuery(""); m.setFilter(.running); check("state filter", m.filtered.count == 3)
        m.setFilter(nil)
        check("fixture declares list and inspect only", m.provider.operations == [.list, .inspect])

        m.select(gateway); m.setQuery("valkey")
        check("search hides selection", m.selection == nil && m.inspect == .idle)
        m.setQuery(""); check("clear restores rows not selection", m.filtered.count == 7 && m.selection == nil)
        m.select(gateway); m.setFilter(.paused)
        check("filter hides selection", m.selection == nil); m.setFilter(nil)
        m.select(gateway); m.choose(.recipes)
        check("place change clears selection", m.selection == nil && m.notice == nil)
        m.choose(.containers)

        let qp = fast()
        let q = ContainersModel(provider: qp); await q.refresh()
        q.select(gateway); q.select(cache); await settle()
        check("queued load not started", qp.inspected == [cache])

        let vp = fast(); vp.vanishOnRefresh = true
        let v = ContainersModel(provider: vp)
        await v.refresh()
        check("vanish starts unselected", v.selection == nil && v.filtered.count == 7)
        v.setQuery("registry.node"); v.select(long); await settle()
        await v.refresh()
        check("vanished selection cleared", v.selection == nil && v.inspect == .idle && v.filtered.isEmpty)
        check("vanish notice names it", v.notice == "\(FixtureProvider.longName) is no longer in this scope.")
        let wp = fast(); wp.vanishOnRefresh = true; wp.inspectDelay = .seconds(5)
        let w = ContainersModel(provider: wp); await w.refresh()
        wp.listDelay = .milliseconds(80)
        let pending = Task { await w.refresh() }
        _ = await waitUntil { wp.listCount > 1 }
        w.select(long); await pending.value
        check("select during refresh named", w.inspect == .idle && w.notice == "\(FixtureProvider.longName) is no longer in this scope.")

        let sp = fast(); sp.inspectDelay = .milliseconds(120)
        let s = ContainersModel(provider: sp); await s.refresh()
        s.select(gateway); await Task.yield(); try? await Task.sleep(for: .milliseconds(20))
        sp.inspectDelay = .milliseconds(5); s.select(cache)
        try? await Task.sleep(for: .milliseconds(200))
        if case .loaded(let i) = s.inspect { check("stale inspection dropped", i.id == cache) } else { check("stale inspection dropped", false) }

        // Stale refresh: the older request was decided as a failure when it started and completes last.
        let rp = fast(); rp.listDelay = .milliseconds(120); rp.failingReads = 1
        let r = ContainersModel(provider: rp)
        let older = Task { await r.refresh() }
        await Task.yield(); try? await Task.sleep(for: .milliseconds(10))
        rp.listDelay = .milliseconds(5)
        await r.refresh(); await older.value
        check("newer refresh wins over older failure", r.phase == .loaded && r.containers.count == 7)

        let op = fast(); op.outageAfterFirst = true
        let o = ContainersModel(provider: op); await o.refresh()
        o.select(gateway); await settle(); await o.refresh()
        check("outage clears rows and inspector", o.phase == .unavailable && o.containers.isEmpty && o.selection == nil && o.inspect == .idle)

        let dp = fast(); dp.unavailableReads = 1
        let d = ContainersModel(provider: dp)
        await d.refresh(); check("unavailable distinct", d.phase == .unavailable)
        await d.refresh(); check("unavailable recovers", d.phase == .loaded)
        let fp = fast(); fp.failingReads = 1
        let f = ContainersModel(provider: fp); await f.refresh()
        if case .failed = f.phase { check("failure distinct", true) } else { check("failure distinct", false) }
        let ep = fast(); ep.empty = true
        let e = ContainersModel(provider: ep); await e.refresh()
        check("empty distinct", e.phase == .loaded && e.containers.isEmpty)

        let recipes = ContainersModel().recipes
        check("valid new name", RecipeStore.nameIssue("web:2", among: recipes, excluding: nil) == nil)
        check("exact duplicate", RecipeStore.nameIssue("tools:1", among: recipes, excluding: nil) == .duplicate)
        check("canonical alias duplicate", RecipeStore.nameIssue("docker.io/library/tools:1", among: recipes, excluding: nil) == .duplicate)
        check("index alias duplicate", RecipeStore.nameIssue("index.docker.io/library/tools:1", among: recipes, excluding: nil) == .duplicate)
        check("implicit latest differs", RecipeStore.nameIssue("tools", among: recipes, excluding: nil) == nil)
        check("latest alias", ImageReference.normalised("tools") == ImageReference.normalised("docker.io/library/tools:latest"))
        check("uppercase path invalid", RecipeStore.nameIssue("Tools:1", among: recipes, excluding: nil) == .invalid)
        check("registry with port valid", ImageReference.normalised("localhost:5000/app") == "localhost:5000/app:latest")
        check("own name not duplicate", RecipeStore.nameIssue("tools:1", among: recipes, excluding: recipes[0].id) == nil)

        let store = RecipeStore(); store.saveDelay = .milliseconds(40); store.failNextSave = true
        let rm = ContainersModel(provider: fast(), recipeStore: store)
        await rm.refresh()
        rm.beginNewRecipe(); rm.draft?.name = "web:2"
        check("blank dockerfile blocks save", !rm.canSave)
        rm.draft?.dockerfile = "FROM nginx:1.29"
        let failed = await rm.saveDraft()
        check("failed save keeps draft", !failed && rm.draft?.name == "web:2" && rm.saveError != nil && rm.recipes.count == 2)
        let first = Task { await rm.saveDraft() }
        let started = await waitUntil { rm.isSaving }
        check("save in flight (deterministic wait)", started)
        let second = await rm.saveDraft()
        rm.draft?.dockerfile = "FROM nginx:1.29\nEXPOSE 80"
        if let s = rm.draft?.id { rm.closeEditor(s) }
        check("editor stays open while saving", rm.draft != nil)
        let firstResult = await first.value
        check("double save refused", firstResult && !second && rm.recipes.filter { $0.name == "web:2" }.count == 1)
        check("text typed mid-save kept", rm.draft?.dockerfile == "FROM nginx:1.29\nEXPOSE 80" && rm.draft?.isDirty == true)

        // A late close from an earlier editor session can't close a reopened one.
        let oldSession = rm.draft!.id
        rm.closeEditor(oldSession)
        rm.beginEdit(rm.recipes[0].id)
        rm.closeEditor(oldSession)
        check("stale close ignored", rm.draft != nil && rm.draft?.id != oldSession)
        if let s = rm.draft?.id { rm.closeEditor(s) }

        let editID = rm.recipes[0].id
        rm.beginEdit(editID); rm.draft?.dockerfile = "FROM alpine:3.22"
        let editing = Task { await rm.saveDraft() }
        _ = await waitUntil { rm.isSaving }
        rm.draft = nil; rm.beginEdit(rm.recipes[1].id)   // dismissed and another opened (only possible mid-save via model)
        let reopenedName = rm.draft?.name
        _ = await editing.value
        check("other editor untouched by save", rm.draft?.name == reopenedName && rm.recipes.first { $0.id == editID }?.dockerfile == "FROM alpine:3.22")
        if let s = rm.draft?.id { rm.closeEditor(s) }

        rm.choose(.recipes)
        rm.setRecipeQuery("tools")
        rm.beginNewRecipe(); rm.draft?.name = "review:2"; rm.draft?.dockerfile = "FROM alpine:3.22"
        _ = await rm.saveDraft()
        check("saved recipe visible and selected", rm.recipeQuery.isEmpty && rm.filteredRecipes.contains { $0.id == rm.recipeSelection } && rm.recipes.first { $0.id == rm.recipeSelection }?.name == "review:2")
        rm.setRecipeQuery("tools")
        check("query hides selection", rm.recipeSelection == nil)
        rm.setRecipeQuery("")

        // Removal questions: per-prompt identity, refused with an editor open.
        let before = rm.containers
        check("scope populated before removal", before.count == 7)
        let a = rm.recipes[0], b = rm.recipes[1]
        rm.selectRecipe(a.id); rm.beginEdit(a.id); rm.requestRemoval(a.id)
        check("no question with editor open", rm.pendingRemoval == nil)
        if let s = rm.draft?.id { rm.closeEditor(s) }

        rm.requestRemoval(a.id)
        let promptA = rm.pendingRemoval
        if let promptA { rm.cancelRemoval(promptA.token) }
        rm.selectRecipe(b.id); rm.requestRemoval(b.id)
        let promptB = rm.pendingRemoval
        let staleRemoved = promptA.map { rm.confirmRemoval($0) } ?? true
        check("stale confirm refused", !staleRemoved && rm.recipes.contains { $0.id == a.id })
        check("stale confirm leaves newer question", rm.pendingRemoval == promptB && promptB != nil)

        rm.removalAlertShown = false; rm.removalAlertDismissed()   // binding cleared before the action runs
        let removed = promptB.map { rm.confirmRemoval($0) } ?? false
        let replay = promptB.map { rm.confirmRemoval($0) } ?? true
        check("removal works once, Docker untouched", removed && !replay && !rm.recipes.contains { $0.id == b.id } && rm.containers == before)

        rm.selectRecipe(a.id); rm.requestRemoval(a.id)
        let promptC = rm.pendingRemoval
        rm.setRecipeQuery("zzz")
        let afterQuery = promptC.map { rm.confirmRemoval($0) } ?? true
        check("query change withdraws question", !afterQuery && rm.recipes.contains { $0.id == a.id })
        rm.setRecipeQuery("")

        rm.selectRecipe(a.id); rm.requestRemoval(a.id)
        let promptD = rm.pendingRemoval
        if let i = rm.recipes.firstIndex(where: { $0.id == a.id }) { rm.recipes[i].dockerfile += "\n# edited elsewhere" }
        let changed = promptD.map { rm.confirmRemoval($0) } ?? true
        check("changed record refused", !changed && rm.recipes.contains { $0.id == a.id })

        rm.selectRecipe(a.id); rm.requestRemoval(a.id)
        let promptE = rm.pendingRemoval
        rm.removalAlertShown = false; rm.removalAlertDismissed()   // dismissed with no button
        _ = await waitUntil { rm.pendingRemoval == nil }
        let afterDismiss = promptE.map { rm.confirmRemoval($0) } ?? true
        check("dismissed question withdrawn", !afterDismiss && rm.recipes.contains { $0.id == a.id })

        rm.selectRecipe(a.id); rm.requestRemoval(a.id)
        let promptF = rm.pendingRemoval
        rm.choose(.containers)
        let afterPlace = promptF.map { rm.confirmRemoval($0) } ?? true
        check("place change withdraws question", !afterPlace && rm.pendingRemoval == nil)

        print(failures == 0 ? "SELFTEST OK" : "SELFTEST FAILED \(failures)")
        return failures == 0 ? 0 : 1
    }
}
