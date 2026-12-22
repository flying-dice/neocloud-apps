Feature: Leave no shells behind (story 008)
  Recover when the host has reclaimed the shell.

  Scenario: Restart after a timeout
    Given the "ended" screen
    Then I see "This session has ended: Terminal was away for too long."
    When I tap "Restart"
    Then I don't see "Restart"
    And I don't see "This session has ended: Terminal was away for too long."
