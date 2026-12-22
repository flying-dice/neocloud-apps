Feature: Keep names and settings where no server can run

  Scenario: Keep settings available without a server
    Given the "unavailable" screen
    Then I see "Not available on this host"
    And I see "Port"
    And I don't see "Choose Docker"

  Scenario: Explain why logs are unavailable
    Given the "log-unavailable" screen
    Then I see "Not Available on This Host"
