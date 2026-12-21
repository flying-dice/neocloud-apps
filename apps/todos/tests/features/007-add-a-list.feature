Feature: Create a list (story 007)

  Scenario: A new list opens ready for its first task
    Given the "new-list" screen
    When I type "Travel"
    And I tap "Done"
    Then I see "Travel"
    And I see "No Todos"

  Scenario: A duplicate name is refused regardless of case
    Given the "new-list-refused" screen
    Then I see "There’s already a list called Work."
    When I tap "Cancel"
    Then I see "Lists"
