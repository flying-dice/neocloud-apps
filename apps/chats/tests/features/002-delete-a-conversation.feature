Feature: Delete a conversation
  A deleted conversation leaves the chats once the person has confirmed, and a deleted chat can be deleted for good.

  Scenario: Confirming deletes the conversation
    Given the "group-details" screen
    When I tap "Delete this Conversation"
    And I tap "Delete Conversation"
    Then I don't see "Release 0.4.0 readiness"

  Scenario: Cancelling keeps the conversation
    Given the "group-details" screen
    When I tap "Delete this Conversation"
    And I tap "Cancel"
    Then I see "Release 0.4.0 readiness"

  Scenario: Confirming deletes a deleted chat for good
    Given the "list" screen
    When I tap "Filters"
    And I tap "Recently Deleted"
    And I tap "More"
    And I tap "Select Chats"
    And I tap "Old migration notes"
    And I tap "Delete"
    And I tap "Delete"
    Then I don't see "Old migration notes"

  Scenario: Restoring returns a deleted conversation to Chats
    Given the "filters" screen
    When I tap "Recently Deleted"
    And I tap "More"
    And I tap "Select Chats"
    And I tap "Old migration notes"
    And I tap "Restore"
    Then I don't see "Old migration notes"
    When I tap "Done"
    And I tap "Filters"
    And I tap "All Chats"
    Then I see "Old migration notes"

  Scenario: Cancelling permanent deletion keeps the deleted chat
    Given the "filters" screen
    When I tap "Recently Deleted"
    And I tap "More"
    And I tap "Select Chats"
    And I tap "Old migration notes"
    And I tap "Delete"
    Then I see "You can’t undo this."
    When I tap "Cancel"
    Then I see "Old migration notes"
