Feature: Browse open todos (story 001)

  Scenario: Today includes overdue tasks but leaves out future ones
    Given the "today" screen
    Then I see "Send the venue deposit"
    And I see "Review the rollout checklist"
    And I don't see "Book the return train"

  Scenario: An empty list offers a way to start
    Given the "empty" screen
    Then I see "No Todos"
    When I tap "New Todo"
    Then I see "Done"

  Scenario: The first list can be created from an empty board
    Given the "no-lists" screen
    When I tap "Add List"
    Then I see "New List"

  Scenario: Scheduled includes future tasks and excludes undated ones
    Given the "scheduled" screen
    Then I see "Book the return train"
    And I see "Renew the passport"
    And I don't see "Draft the quarterly plan"

  Scenario: Completed shows the original lists and has no add button
    Given the "completed" screen
    Then I see "Home"
    And I see "Work"
    And I don't see "New Todo"
