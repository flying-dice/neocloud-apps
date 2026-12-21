Feature: Move an issue

  Scenario: Move a card to Done
    Given the "issue-menu" screen
    When I tap "Move to Done"
    Then I don't see "Move to Done"
    And I see "In Progress, 1"
