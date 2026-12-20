import Foundation

enum Fixture: String { case populated, reader, empty, failed, loading }

struct LaunchOptions {
    var fixture: Fixture = .populated
    var narrow = false
    var installed = false
    var refusals = 1
    init(_ args: [String] = ProcessInfo.processInfo.arguments) {
        for f in [Fixture.reader, .empty, .failed, .loading] where args.contains("-\(f.rawValue)") { fixture = f }
        narrow = args.contains("-narrow")
        installed = args.contains("-installed")
        if args.contains("-no-refusal") { refusals = 0 }
    }
}

enum Fixtures {
    static func file(_ p: String, _ t: String) -> SkillFile { SkillFile(id: UUID(), path: p, text: t, revision: 1) }
    static func skill(_ n: String, _ files: [SkillFile]) -> Skill { Skill(id: UUID(), name: n, files: files) }
    static let longLine = "Record https://releases.example.invalid/very/long/verification/path/that/never/breaks/naturally/and/must/wrap/inside/its/box/v1.2.0/evidence.json in the handover."

    static var skills: [Skill] { [
        skill("release-check", [
            file("SKILL.md", """
            ---
            name: release-check
            description: Verify evidence before publishing a release.
            version: 1.2.0
            tags: [release, quality]
            ---

            # Release check

            Confirm the version, evidence and published link.

            ## Before publishing

            - Confirm the tag matches the release.
            - Open each verification link.
            """),
            file("checks.md", "# Checks\n\n- Archive signed\n- \(longLine)\n"),
            file("rollout.md", "# Rollout\n\nStage, then widen.\n"),
        ]),
        skill("release-notes", [
            file("SKILL.md", "---\ndescription: Draft release notes with evidence links from merged changes.\nversion: 0.4.0\ntags:\n  - release\n  - writing\n---\n\n# Release notes\n\nGroup changes by audience.\n"),
        ]),
        skill("review-changes", [
            file("SKILL.md", "---\ndescription: Review a change against its acceptance criteria.\nversion: 1.0.0\ntags: quality\n---\n\n# Review\n\nRead the story first.\n"),
            file("rubric.txt", "correctness, clarity, tests\n"),
        ]),
        skill("write-handover", [
            file("SKILL.md", "---\ndescription: Summarise work so another person can pick it up.\ntags: [writing]\n---\n\n# Handover\n"),
        ]),
        skill("scratch", [file("SKILL.md", "# Scratch\n\nNo front matter yet.\n")]),
    ] }
}
