Feature: Start, stop and restart a container

  Scenario: Start a stopped service
    Given the "container-stopped" screen
    When I tap "Start"
    Then I see "Stop"
    And I see "Restart"

  Scenario: Stop a running database
    Given the "container" screen
    When I tap "Stop"
    Then I see "Start"
    And I don't see "Stop"
