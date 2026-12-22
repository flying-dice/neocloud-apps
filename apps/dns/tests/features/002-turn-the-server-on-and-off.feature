Feature: Turn the server on and off

  Scenario: Inspect the stopped server
    Given the "off" screen
    Then I see "Off"
    And I don't see "Retry"

  Scenario: Choose a connection before starting
    Given the "docker-unreachable" screen
    When I tap "Choose Docker"
    Then I see "Connect"
