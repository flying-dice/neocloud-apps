Feature: Recover from a failure

  Scenario: Dismiss the failed move
    Given the "move-failed" screen
    Then I see "The node didn’t answer. Check your connection, then try again."
    When I tap "OK"
    Then I see "Move the blog to the new template"

  Scenario: Offer a retry after load failure
    Given the "failed" screen
    Then I see "Projects Didn’t Load"
    And I see "Try Again"
