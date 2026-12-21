Feature: Browse projects

  Scenario: Open a project
    Given the "projects" screen
    When I tap "Website"
    Then I see "Fix the footer links"

  Scenario: Start from an empty workspace
    Given the "empty" screen
    Then I see "No Projects"
    And I see "New Project"
