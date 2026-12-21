Feature: Change a list (story 015)

  Scenario: Cancelling a colour change returns to the same list
    Given the "list-info" screen
    When I tap "Red"
    And I tap "Cancel"
    Then I see "Work"
    And I see "Review the rollout checklist"
