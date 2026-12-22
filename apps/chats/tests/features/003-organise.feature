Feature: Organise chats

  Scenario: Archive removes a selected chat from the list
    Given the "select" screen
    When I tap "Rename the settings module"
    And I tap "Archive"
    Then I don't see "Rename the settings module"
    And I see "Release 0.4.0 readiness"

  Scenario: Restore removes a chat from the archive
    Given the "archived" screen
    When I tap "More"
    And I tap "Select Chats"
    And I tap "Cache the dependency install"
    And I tap "Restore"
    Then I don't see "Cache the dependency install"

  Scenario: Open a group transcript
    Given the "list" screen
    When I tap "Release 0.4.0 readiness"
    Then I see "Are we ready to cut 0.4.0?"

  Scenario: Retry a failed load
    Given the "failed" screen
    When I tap "Try Again"
    Then I see "Rename the settings module"
