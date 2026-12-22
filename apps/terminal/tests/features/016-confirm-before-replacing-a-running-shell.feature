Feature: Confirm before ending a running shell (story 016)
  Back out of ending a live shell.

  Scenario: Keep working in the original session
    Given the "session" screen
    When I tap "More"
    And I tap "End Session"
    Then I see "End this session?"
    When I tap "Cancel"
    Then I don't see "End this session?"
    And "Terminal output" shows "built in 3.21s"
