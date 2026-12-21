Feature: Add a todo (story 002)

  Scenario: A new task stays in Work after entry ends
    Given the "adding" screen
    When I type "Plan lunch"
    And I tap "Done"
    Then I see "Plan lunch"
    And I don't see "Done"

  Scenario: An overlong draft explains why it cannot be saved
    Given the "adding-refused" screen
    Then I see "A title can have at most 500 characters."
    And I see "Done"

  Scenario: Return keeps entry open for the next task
    Given the "adding" screen
    When I type "Check tickets" and press Return
    And I type "Send tickets"
    And I tap "Done"
    Then I see "Check tickets"
    And I see "Send tickets"
