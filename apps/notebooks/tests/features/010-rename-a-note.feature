Feature: Rename a note

  Scenario: Explain a duplicate title
    Given the "title-taken" screen
    Then I see "Another note is called “Launch plan”."

  Scenario: Read the renamed note
    Given the "renamed" screen
    Then I see "Beta launch plan"
    And I see "This week"
