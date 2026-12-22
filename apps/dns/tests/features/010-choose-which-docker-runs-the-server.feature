Feature: Choose which Docker runs the server

  Scenario: Explain how to return to this machine
    Given the "docker" screen
    Then I see "Leave it empty to use this machine’s Docker."
    And I see "Connect"
