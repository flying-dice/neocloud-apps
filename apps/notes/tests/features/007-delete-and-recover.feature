Feature: Delete and recover a note

  Scenario: Delete without a question
    Given the "note-menu" screen
    When I tap "Delete"
    Then I see "All Notes"
    Then I don't see "Christmas cards"
    When I tap "Folders"
    When I tap "Recently Deleted"
    Then I see "Christmas cards"

  Scenario: See how long a deleted note stays
    Given the "deleted" screen
    Then I see "Notes wait here for 30 days, then are deleted for good."
    Then I don't see "Search"
    When I tap "Parking"
    Then I see "Recover"
    Then I don't see "More"

  Scenario: Recover to the original folder
    Given the "deleted-note" screen
    When I tap "Recover"
    Then I see "More"
    When I tap "Recently Deleted"
    Then I don't see "Old standup notes"
    When I tap "Folders"
    When I tap "Work"
    Then I see "Old standup notes"
