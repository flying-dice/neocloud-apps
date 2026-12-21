Feature: Add a skill or a file

  Scenario: Create a named skill
    Given the "new-skill" screen
    When I type "deploy"
    And I tap "Add"
    Then I see "deploy"
    And I see "SKILL.md"

  Scenario: Start writing a new file
    Given the "new-file" screen
    When I type "notes.txt"
    And I tap "Add"
    Then I see "notes.txt"
    And I see "Save"
