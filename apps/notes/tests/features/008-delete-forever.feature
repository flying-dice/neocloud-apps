Feature: Delete a note forever

  Scenario: Read the warning before removing a note forever
    Given the "delete-forever" screen
    Then I see "This note will be deleted immediately. You can’t undo this action."
    Then I see "Cancel"
    Then I see "Delete"
