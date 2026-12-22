Feature: Register an assistant

  Scenario: Start a registration
    Given the "list" screen
    When I tap "New Assistant"
    Then I see "Add Photo"
    And I see "Cancel"

  Scenario: Start from a remote list
    Given the "lists" screen
    When I tap "Remote"
    And I tap "New Assistant"
    Then I see "address"
    And I don't see "command"

  Scenario: Close a blank registration
    Given the "new" screen
    When I tap "Cancel"
    Then I see "Build Bot"
    And I don't see "Add Photo"
