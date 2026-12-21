Feature: See where a project's work stands

  Scenario: Switch to columns
    Given the "project-menu" screen
    When I tap "View as Columns"
    Then I see "Fix the footer links"
    When I tap "More"
    Then I see "View as List"
