Feature: Edit a container
  Saving asks before replacing a container.

  Scenario: Cancelling recreation keeps the editor open
    Given the "edit-recreate" screen
    Then I see "Recreate “notes-db”?"
    When I tap "Cancel"
    Then I see "Edit Container"
