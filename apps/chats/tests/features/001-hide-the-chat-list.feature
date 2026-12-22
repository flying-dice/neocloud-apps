Feature: Hide the chat list on iPad

  Scenario: Narrow windows keep filters behind the list
    Given the "list" screen
    Then I see "New Chat"
    And I don't see "Full Screen"
    When I tap "Filters"
    Then I see "Recently Deleted"

  Scenario: Narrow conversations return to the list
    Given the "group" screen
    Then I don't see "Full Screen"
    When I tap "Chats"
    Then I see "New Chat"
    And I see "Release 0.4.0 readiness"
