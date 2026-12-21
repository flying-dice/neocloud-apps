Feature: Pin a note

  Scenario: Pin and unpin an open note
    Given the "note-menu" screen
    When I tap "Pin Note"
    When I tap "More"
    When I tap "Unpin Note"
    When I tap "More"
    Then I see "Pin Note"
