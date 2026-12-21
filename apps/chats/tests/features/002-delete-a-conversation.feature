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
