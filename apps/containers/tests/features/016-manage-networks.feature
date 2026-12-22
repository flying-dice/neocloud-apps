Feature: Manage networks

  Scenario: Identify an out of range gateway
    Given the "new-network-gateway" screen
    Then I see "The gateway must lie inside 10.20.0.0/16."

  Scenario: Inspect a Docker network
    Given the "network-builtin" screen
    Then I see "172.17.0.1"
    And I don't see "Remove Network"
