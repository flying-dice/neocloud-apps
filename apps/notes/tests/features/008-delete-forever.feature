Feature: Delete a note forever
  A note deleted for good is gone from the deleted notes, once the person has confirmed.

  Scenario: Confirming deletes the note for good
    Given the "delete-forever" screen
    When I tap "Delete"
    And I tap "Recently Deleted"
    Then I don't see "Old standup notes"

  Scenario: Cancelling keeps the note
    Given the "delete-forever" screen
    When I tap "Cancel"
    And I tap "Recently Deleted"
    Then I see "Old standup notes"
