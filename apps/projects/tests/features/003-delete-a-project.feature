Feature: Delete a project

  Scenario: Remove Website and return to projects
    Given the "delete-project" screen
    When I tap "Delete"
    Then I see "Mobile App"
    And I don't see "Website"

  Scenario: Keep Website
    Given the "delete-project" screen
    When I tap "Cancel"
    Then I see "Fix the footer links"
