Feature: Delete a todo (story 006)

  Scenario: Deleting from Details returns to the remaining tasks
    Given the "details" screen
    When I tap "Delete Todo"
    Then I see "Draft the quarterly plan"
    And I don't see "Review the rollout checklist"
