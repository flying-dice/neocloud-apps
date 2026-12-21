Feature: Focus on one note

  Scenario: Return through the list to folders
    Given the "note" screen
    When I tap "All Notes"
    Then I see "Christmas cards"
    When I tap "Folders"
    Then I see "Recently Deleted"
