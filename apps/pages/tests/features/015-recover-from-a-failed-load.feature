Feature: Recover from a failed load

  Scenario: Offer another load
    Given the "failed" screen
    Then I see "Pages Didn’t Load"
    And I see "Try Again"

  Scenario: Keep the last sites after a failed refresh
    Given the "stale" screen
    Then I see "These sites may be out of date"
    And I see "Blog"
