Feature: Recover from a failed start (story 006)
  A shell that couldn't be started says why, in the host's words when it gives them, and can be tried again.

  Scenario: A failed start says why and offers Try Again
    Given the "failed" screen
    Then I see "The shell couldn’t be started."
    And I see "Try Again"

  Scenario: The host's own reason is shown
    Given the "refused" screen
    Then I see "Open Terminal directly to use a session."

  Scenario: Try Again starts the shell
    Given the "failed" screen
    When I tap "Try Again"
    Then I don't see "Try Again"
