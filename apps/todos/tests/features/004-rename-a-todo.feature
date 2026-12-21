Feature: Rename a todo (story 004)

  Scenario: A blank title explains what went wrong
    Given the "details-title-refused" screen
    Then I see "A todo needs a title."
