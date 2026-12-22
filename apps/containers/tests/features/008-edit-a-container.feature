Feature: Edit a container

  Scenario: Keep editing instead of recreating
    Given the "edit-recreate" screen
    Then I see "Recreate “notes-db”?"
    When I tap "Cancel"
    Then I see "Edit Container"
