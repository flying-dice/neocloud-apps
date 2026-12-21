Feature: Go to a note by name

  Scenario: Make an unmatched note
    Given the "goto-make" screen
    When I tap "Make “Support”"
    Then I see "Markdown"

  Scenario: Cancel without creating
    Given the "goto-make" screen
    When I tap "Cancel"
    Then I see "All Notes"
