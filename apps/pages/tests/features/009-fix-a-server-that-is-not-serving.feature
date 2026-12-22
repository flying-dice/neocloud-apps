Feature: Fix a server that is not serving

  Scenario: Offer recovery for a stopped server
    Given the "stopped" screen
    Then I see "The server is not running"
    And I see "Try Again"

  Scenario: Explain a Docker outage
    Given the "docker-down" screen
    Then I see "Docker isn’t answering"
    And I see "Try Again"
