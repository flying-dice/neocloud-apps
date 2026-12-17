import SwiftUI
import UIKit

@main
struct TerminalStudyApp: App {
    @StateObject private var studio = Studio()

    var body: some Scene {
        WindowGroup {
            BoundedWindow(config: studio.config) {
                TerminalWindow(model: studio.model)
            }
            .environmentObject(studio)
            .environment(\.studyReduced, studio.config.reduced)
            .preferredColorScheme(studio.config.appearance)
        }
    }
}

/// -TSWidth and -TSHeight draw the window at a narrow size, centred in the device, with a hairline edge.
struct BoundedWindow<Content: View>: View {
    let config: LaunchConfig
    @ViewBuilder let content: Content

    var body: some View {
        if config.width == nil && config.height == nil {
            content
        } else {
            GeometryReader { geo in
                content
                    .frame(width: min(config.width ?? geo.size.width, geo.size.width),
                           height: min(config.height ?? geo.size.height, geo.size.height))
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color(uiColor: .separator)))
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .background(Color(uiColor: .secondarySystemBackground).ignoresSafeArea())
        }
    }
}

extension Color {
    /// The shared NeoCloud control blue: #0066cc light, #409cff dark.
    static let studyTint = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x40 / 255, green: 0x9C / 255, blue: 1, alpha: 1)
        : UIColor(red: 0, green: 0x66 / 255, blue: 0xCC / 255, alpha: 1) })
}

extension Color {
    /// Text on a tint fill. Proposed: black in dark (#409cff with white is 2.8:1), white in light.
    static let onStudyTint = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? .black : .white })
}

private struct ReducedKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// Stands in for Reduce Transparency and Reduce Motion when the simulator setting can't be driven (-TSReduced 1).
    var studyReduced: Bool {
        get { self[ReducedKey.self] }
        set { self[ReducedKey.self] = newValue }
    }
}
