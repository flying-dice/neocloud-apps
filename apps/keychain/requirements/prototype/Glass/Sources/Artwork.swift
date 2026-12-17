import SwiftUI

/// The app's own key: a solid purple tile with a white key, used for availability and the privacy cover.
struct KeyMark: View {
    var size: CGFloat = 72
    var dimmed = false
    var body: some View {
        RoundedRectangle(cornerRadius: size * 0.27, style: .continuous)
            .fill(dimmed ? Color(.systemGray) : Color.purple)
            .frame(width: size, height: size)
            .overlay {
                Image(systemName: "key.horizontal.fill")
                    .font(.system(size: size * 0.46, weight: .semibold))
                    .foregroundStyle(.white)
            }
            .accessibilityHidden(true)
    }
}

/// Per-item artwork: service monogram tile, tinted by service, with a badge carrying the account's
/// distinguishing suffix. Digits sit on a filled badge, letters on an outlined one, so 1 and l differ
/// by shape as well as glyph. The badge shows up to three trailing digits.
struct ItemArt: View {
    let item: Item
    var size: CGFloat = 40

    private var suffix: (text: String, digits: Bool) {
        let digits = String(item.account.reversed().prefix { $0.isNumber }.reversed())
        if !digits.isEmpty { return (String(digits.suffix(3)), true) }
        return (String(item.account.suffix(1)), false)
    }

    var body: some View {
        let tint = Palette.tint(for: item.service)
        let s = suffix
        RoundedRectangle(cornerRadius: size * 0.26, style: .continuous)
            .fill(tint)
            .frame(width: size, height: size)
            .overlay {
                Text(String(item.service.prefix(1)).uppercased())
                    .font(.system(size: size * 0.46, weight: .bold, design: .rounded))
                    .foregroundStyle(.white)
            }
            .overlay(alignment: .bottomTrailing) {
                Text(s.text)
                    .font(.system(size: size * 0.3, weight: .heavy, design: s.digits ? .monospaced : .serif))
                    .foregroundStyle(s.digits ? Color(.systemBackground) : Color(.label))
                    .padding(.horizontal, size * 0.08)
                    .frame(minWidth: size * 0.46, minHeight: size * 0.46)
                    .background(Capsule().fill(s.digits ? Color(.label) : Color(.systemBackground)))
                    .overlay(Capsule().strokeBorder(s.digits ? Color(.systemBackground) : tint, lineWidth: 1.5))
                    .fixedSize()
                    .offset(x: size * 0.14, y: size * 0.12)
            }
            .accessibilityHidden(true)
    }
}

enum Palette {
    // Solid tints behind white glyphs. Contrast to be measured on device.
    static let tints: [Color] = [
        Color(red: 0.36, green: 0.20, blue: 0.70), Color(red: 0.05, green: 0.40, blue: 0.62),
        Color(red: 0.62, green: 0.18, blue: 0.20), Color(red: 0.13, green: 0.42, blue: 0.24),
        Color(red: 0.55, green: 0.30, blue: 0.05)
    ]
    static func tint(for s: String) -> Color {
        tints[abs(s.unicodeScalars.reduce(0) { $0 &+ Int($1.value) }) % tints.count]
    }

    private static func dynamic(light: UInt32, dark: UInt32) -> Color {
        func ui(_ hex: UInt32) -> UIColor {
            UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255,
                    blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
        }
        return Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? ui(dark) : ui(light) })
    }

    /// Prominent action fill behind white text (#0059B2 in both appearances to retain contrast with white).
    static let action = dynamic(light: 0x0059B2, dark: 0x0059B2)
    /// Blue for text and icons on content or glass: dark blue in light, light blue in dark (to be measured).
    static let link = dynamic(light: 0x0059B2, dark: 0x7CB8FF)
    /// Destructive text on glass; to be measured.
    static let danger = dynamic(light: 0xB51214, dark: 0xFF7A73)
    /// Opaque neutral for the shared account prefix and other supporting text.
    static let muted = dynamic(light: 0x51515A, dark: 0xC4C4CC)
    /// Opaque selected-row fill; text on it stays label / muted.
    static let selected = dynamic(light: 0xDCDCE4, dark: 0x3A3A42)
}

/// Account text that splits the shared prefix (muted) from the distinguishing tail (primary, heavy, monospaced).
struct AccountText: View {
    let account: String
    let sharedPrefix: Int
    var body: some View {
        let n = min(sharedPrefix, max(account.count - 1, 0))
        let head = Text(account.prefix(n)).foregroundStyle(Palette.muted)
        let tail = Text(account.dropFirst(n)).fontWeight(.heavy).monospaced().foregroundStyle(Color(.label))
        Text("\(head)\(tail)")
            .lineLimit(nil)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityLabel(account)
    }
}
