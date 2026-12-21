Feature: Edit an issue

  Scenario: Change the priority
    Given the "issue" screen
    When I tap "High"
    And I tap "Low"
    Then I see "Low"
