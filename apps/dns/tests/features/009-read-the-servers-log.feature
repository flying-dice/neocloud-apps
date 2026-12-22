Feature: Read the server's log

  Scenario: Explain the empty log
    Given the "log-off" screen
    Then I see "No Log Yet"
