// The sample notebooks: rich enough for every story's states. Times count back from launch, so the web's fixtures
// (tests/spec/fixtures.js) are given the same clock. Launch Plan has bookmarks, tags, links (one to a note that doesn't
// exist yet), backlinks, tasks, a table, code, a long title and an empty note; Reading List is empty.
import Foundation

struct Sample {
    let notebooks: [Notebook]
    let notes: [Note]

    init(now: Date) {
        func ago(days: Int, hours: Double = 0) -> Date {
            let day = Calendar.current.startOfDay(for: now)
            // Today's notes earlier than launch, at fixed clock times where it matters.
            return days == 0 ? now.addingTimeInterval(-hours * 3600) : day.addingTimeInterval(Double(-days) * 86400 + 10 * 3600 + hours * 60)
        }
        let yesterday = Rules.dayTitle(Calendar.current.date(byAdding: .day, value: -1, to: now)!)
        notebooks = [
            Notebook(id: 1, name: "Launch Plan"),
            Notebook(id: 2, name: "Research"),
            Notebook(id: 3, name: "Journal"),
            Notebook(id: 4, name: "Reading List"),
        ]
        notes = [
            Note(id: 1, notebook: 1, title: "Launch plan", body: """
                # Launch plan

                The public beta opens on **12 January**. Everything here leads up to that day; [[Beta feedback]] decides what slips.

                ## This week

                - [x] Freeze the [[Navigation map]]
                - [ ] Agree the [[Pricing]] tiers
                - [ ] Draft the [[Support playbook]]
                  - [ ] Ask the agents for common questions

                ## Milestones

                | Date | Milestone |
                | --- | --- |
                | 5 Jan | Release candidate |
                | 12 Jan | Public beta |

                > Ship the smallest thing that answers the question.

                ```
                neoc deploy notebooks --namespace dev
                ```

                #launch #planning
                """, updated: ago(days: 0, hours: 0.5), bookmarked: true),
            Note(id: 2, notebook: 1, title: "Navigation map", body: """
                Three columns on iPad: places, the notes, the note. One stack on iPhone.

                - Places: notebooks, the library, tags
                - Notes: bookmarked first, then by date
                - The note: read first, write on Edit

                Back to the [[Launch plan]]. See also [[Onboarding flow]].

                #design #launch
                """, updated: ago(days: 0, hours: 1.2)),
            Note(id: 3, notebook: 1, title: "Pricing", body: """
                Two tiers for the beta: *Personal* and *Team*. Team adds shared notebooks.

                Numbers wait for [[Beta feedback]].

                #launch #business
                """, updated: ago(days: 1, hours: 4), bookmarked: true),
            Note(id: 4, notebook: 1, title: "Beta feedback", body: """
                Twelve testers so far. The most common ask: find a note by name faster.

                1. Go to Note from the keyboard
                2. Today's note in one step
                3. Fewer taps to tag

                It changes the [[Launch plan]] and the [[Onboarding flow]].

                #research #launch
                """, updated: ago(days: 3)),
            Note(id: 5, notebook: 1, title: "Onboarding flow", body: """
                The first run opens an empty notebook that says what a note is, and how to make one.

                #design
                """, updated: ago(days: 5)),
            Note(id: 6, notebook: 1, title: "Release checklist", body: """
                - [x] Icons
                - [x] Manifest
                - [ ] Store text
                - [ ] Screenshots

                #launch
                """, updated: ago(days: 12)),
            Note(id: 7, notebook: 1, title: "Press kit", body: """
                Logos, screenshots and a short story of the [[Launch plan]].

                #marketing
                """, updated: ago(days: 20)),
            Note(id: 8, notebook: 1, title: yesterday, body: """
                Read through [[Beta feedback]] again. Go to Note matters more than the graph.

                #daily
                """, updated: ago(days: 1, hours: 9)),
            Note(id: 9, notebook: 1, title: "Competitor notes, with a title long enough to be cut short in the list",
                 body: "Most keep links in one flat folder: https://example.com/a/very/long/path/that/does/not/break/anywhere/at/all\n\n#research/competitors",
                 updated: ago(days: 48)),
            Note(id: 10, notebook: 1, title: "Ideas", body: "", updated: ago(days: 60)),
            Note(id: 11, notebook: 2, title: "Reading notes", body: "Papers on linking and recall.\n\n#reading", updated: ago(days: 2)),
            Note(id: 12, notebook: 2, title: "Interview guide", body: "Ask what they do before they open the app.", updated: ago(days: 9)),
            Note(id: 13, notebook: 2, title: "Findings", body: "See [[Reading notes]].", updated: ago(days: 15)),
            Note(id: 14, notebook: 3, title: yesterday, body: "A quiet day.", updated: ago(days: 1)),
        ]
    }
}
