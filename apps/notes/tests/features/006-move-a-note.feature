Feature: Move a note to another folder

  Scenario: Keep reading after moving
    Given the "move-menu" screen
    When I tap "Recipes"
    Then I see "More"
    When I tap "All Notes"
    When I tap "Folders"
    When I tap "Recipes"
    Then I see "Christmas cards"
