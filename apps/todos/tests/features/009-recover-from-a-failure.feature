Feature: Recover from failures (story 009)

  Scenario: Dismissing a refusal leaves the task open
    Given the "refused" screen
    Then I see "Change Not Saved"
    And I see "Try Again"
    When I tap "OK"
    Then I see "Complete Sort the toolbox"

  Scenario: A failed load offers another attempt
    Given the "failed" screen
    Then I see "Todos Didn’t Load"
    And I see "Try Again"
