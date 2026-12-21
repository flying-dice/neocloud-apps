Feature: Create a project

  Scenario: Create and open a project
    Given the "new-project" screen
    When I type "River"
    And I tap "Add"
    Then I see "River"
    And I see "New Issue"

  Scenario: Explain a duplicate key
    Given the "new-project-unmet" screen
    Then I see "Another project has the key WEB."
