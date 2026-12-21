Feature: Recover from a failure

  Scenario: Retry loading the library
    Given the "failed" screen
    When I tap "Try Again"
    Then I see "release-check"

  Scenario: Keep editing after a refusal
    Given the "save-error" screen
    When I tap "OK"
    Then I see "Save"
    And I see "Write"
