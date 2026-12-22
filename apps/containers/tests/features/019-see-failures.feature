Feature: See why something failed
  A refusal explains what failed and leaves the container as it was.

  Scenario: Dismissing a refused start leaves the container stopped
    Given the "failure" screen
    Then I see "Couldn’t Start “object-store”"
    And I see "Copy"
    When I tap "OK"
    Then I see "Start"
    And I don't see "Stop"
