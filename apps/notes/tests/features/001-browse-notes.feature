Feature: Browse notes

  Scenario: See recent and pinned notes together
    Given the "list" screen
    Then I see "All Notes"
    Then I see "Pinned"
    Then I see "Shopping"
    Then I see "Christmas cards"
    Then I don't see "Parking"

  Scenario: Browse just Work
    Given the "folders" screen
    When I tap "Work"
    Then I see "Shell rollout"
    Then I see "Review notes"
    Then I see "3 Notes"
    Then I don't see "Shopping"

  Scenario: Learn how to start
    Given the "empty" screen
    Then I see "No Notes"
    Then I see "Start a note with the compose button."
