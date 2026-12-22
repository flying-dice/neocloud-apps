Feature: See why something failed

  Scenario: Dismiss a refused start and stay stopped
    Given the "failure" screen
    Then I see "Couldn’t Start “object-store”"
    And I see "Copy"
    When I tap "OK"
    Then I see "Start"
    And I don't see "Stop"
