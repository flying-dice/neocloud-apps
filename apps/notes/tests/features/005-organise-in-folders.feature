Feature: Add and delete folders

  Scenario: Correct a name already in use
    Given the "name-taken" screen
    When I tap "OK"
    Then I see "New Folder"
    Then I see "Save"
