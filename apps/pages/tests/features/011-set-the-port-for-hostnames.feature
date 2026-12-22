Feature: Set the port for hostnames

  Scenario: Identify the owner of a reserved port
    Given the "settings-port-error" screen
    Then I see "Port 8081 is the own port of Blog."
