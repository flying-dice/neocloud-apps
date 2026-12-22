Feature: Open a shell (story 001)
  Start a shell even after the last session is gone.

  Scenario: Open the first session
    Given the "empty" screen
    When I tap "New Session"
    Then I see "Session 1"
    And "Terminal output" shows "neocloud@vos-dev"

  Scenario: A pending start explains the wait
    Given the "starting" screen
    Then I see "Starting the shell…"
