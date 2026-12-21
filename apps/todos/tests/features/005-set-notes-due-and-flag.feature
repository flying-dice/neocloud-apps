Feature: Set notes, due date and flag (story 005)

  Scenario: Details show the current day and list alongside the flag
    Given the "details" screen
    Then I see "Due Date"
    And I see "Today"
    And I see "Flag"
    And I see "Work"
