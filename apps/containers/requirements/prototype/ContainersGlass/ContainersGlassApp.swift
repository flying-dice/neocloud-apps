// ContainersGlass — issue #3 design proposal (not approved). Deterministic in-memory fixtures only.
// Build: xcodegen with target ContainersGlass (iOS 27, SWIFT_VERSION 5, GENERATE_INFOPLIST_FILE YES), then
//   xcodebuild -scheme ContainersGlass -destination 'platform=iOS Simulator,name=iPhone 17' build
// Run:   xcrun simctl launch --console booted <bundle id> --selftest        (PASS/FAIL lines; exit 0 when all pass, 1 otherwise)
//        xcrun simctl launch booted <bundle id> --keys vanish,dark
// Keys:  detail loading empty down downstay outage failed vanish slow recipes saveFail installed
//        narrow (360x420) small (320x568) pro11 (834x1210) max contrast dark light

import Foundation
import Observation
import SwiftUI

@main
struct ContainersGlassApp: App {
    @State private var model: ContainersModel?
    private let keys = LaunchKeys()

    var body: some Scene {
        WindowGroup {
            Group {
                if let model {
                    RootFrame(keys: keys).environment(model)
                } else {
                    Color(.systemGroupedBackground).ignoresSafeArea()
                }
            }
            .task { await start() }
        }
    }

    @MainActor private func start() async {
        guard model == nil else { return }
        if LaunchKeys.selfTest { exit(await SelfTest.run()) }
        let provider = FixtureProvider()
        let store = RecipeStore()
        if keys.has("slow") { provider.listDelay = .milliseconds(1500); provider.inspectDelay = .milliseconds(1200); store.saveDelay = .milliseconds(1500) }
        if keys.has("loading") { provider.listDelay = .seconds(3600) }
        if keys.has("empty") { provider.empty = true }
        if keys.has("down") { provider.unavailableReads = 1 }          // recovers on Refresh
        if keys.has("downstay") { provider.unavailableReads = .max }   // live unavailable state
        if keys.has("outage") { provider.outageAfterFirst = true }     // the next Refresh fails mid-session
        if keys.has("failed") { provider.failingReads = 1 }
        if keys.has("vanish") { provider.vanishOnRefresh = true }      // the next Refresh removes the long-named container
        if keys.has("savefail") { store.failNextSave = true }
        let m = ContainersModel(provider: provider, recipeStore: store)
        if keys.has("recipes") { m.choose(.recipes) }
        model = m
        await m.refresh()
        if keys.has("detail") { m.select(FixtureProvider.id(named: "app-gateway")) }
    }
}

struct RootFrame: View {
    let keys: LaunchKeys

    var body: some View {
        let window = WindowView(installed: keys.has("installed"), contrastBoost: keys.has("contrast"))
            .preferredColorScheme(keys.has("dark") ? .dark : keys.has("light") ? .light : nil)
        let sized = Group {
            if keys.has("max") { window.dynamicTypeSize(.accessibility5) } else { window }
        }
        if let size = frameSize {
            ZStack {
                Color(.systemGray3).ignoresSafeArea()
                sized
                    .frame(width: size.width, height: size.height)
                    .clipShape(.rect(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(.secondary, lineWidth: 1))
            }
        } else {
            sized
        }
    }

    private var frameSize: CGSize? {
        if keys.has("small") { return CGSize(width: 320, height: 568) }
        if keys.has("narrow") { return CGSize(width: 360, height: 420) }
        if keys.has("pro11") { return CGSize(width: 834, height: 1210) }
        return nil
    }
}
