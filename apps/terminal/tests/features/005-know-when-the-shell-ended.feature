Feature: Know when the shell ended (story 005)
  A shell that ended says so where the typing happens, and starts again in one step.

  Scenario: An exited shell says so and offers Restart
    Given the "exited" screen
    Then I see "The shell exited."
    And I see "Restart"

  Scenario: Restart starts a fresh shell in the session's place
    Given the "exited" screen
    When I tap "Restart"
    Then I don't see "The shell exited."
    And I don't see "Restart"
