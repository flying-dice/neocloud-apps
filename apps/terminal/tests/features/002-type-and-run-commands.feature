Feature: Type and run commands (story 002)
  What the person types reaches the shell, and what the shell answers shows in the session.

  Scenario: A command typed into a new session runs
    Given the "fresh" screen
    When I type "echo hello" and press Return
    Then "Terminal output" shows "echo hello"
