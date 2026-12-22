Feature: Manage networks
  Network details and validation explain which addresses can be used.

  Scenario: An out-of-range gateway names the required subnet
    Given the "new-network-gateway" screen
    Then I see "The gateway must lie inside 10.20.0.0/16."

  Scenario: The bridge shows its gateway without offering removal
    Given the "network-builtin" screen
    Then I see "172.17.0.1"
    And I don't see "Remove Network"
