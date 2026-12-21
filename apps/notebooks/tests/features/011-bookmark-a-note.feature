Feature: Bookmark a note

  Scenario: Remove a bookmark
    Given the "note-menu" screen
    When I tap "Remove Bookmark"
    And I tap "More"
    Then I see "Bookmark"
