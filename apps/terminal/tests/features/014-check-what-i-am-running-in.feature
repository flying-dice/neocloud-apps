Feature: Check what I am running in (story 014)
  Inspect the session without losing the current command output.

  Scenario: Check the environment and return
    Given the "session" screen
    When I tap "More"
    And I tap "Session Info"
    Then I see "Shell"
    And I see "Started In"
    And I see "Terminal Type"
    And I see "Scrollback"
    And I see "Status"
    And I see "Closing Terminal ends its sessions."
    When I tap "Done"
    Then "Terminal output" shows "built in 3.21s"
