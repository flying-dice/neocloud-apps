Feature: Understand a refused or failed change

  Scenario: Acknowledge a refused stop
    Given the "refused" screen
    Then I see "Not Allowed"
    When I tap "OK"
    Then I see "Up 3 days"
