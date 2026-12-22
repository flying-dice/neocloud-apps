Feature: Start, stop and restart a container
  One action changes whether a service runs.

  Scenario: Starting a stopped service makes Stop available
    Given the "container-stopped" screen
    When I tap "Start"
    Then I see "Stop"
    And I see "Restart"

  Scenario: Stopping the database makes Start available
    Given the "container" screen
    When I tap "Stop"
    Then I see "Start"
    And I don't see "Stop"
