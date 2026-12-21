Feature: Delete a list (story 008)

  Scenario: Cancelling keeps the list and its tasks
    Given the "delete-list" screen
    Then I see "Delete list “Work”?"
    And I see "This will delete all todos in this list."
    When I tap "Cancel"
    Then I see "Draft the quarterly plan"

  Scenario: Deleting Work takes its tasks out of All
    Given the "delete-list" screen
    When I tap "Delete"
    Then I see "All"
    And I don't see "Review the rollout checklist"
    And I see "Sort the toolbox"
