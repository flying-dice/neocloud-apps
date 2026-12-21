Feature: Read a note

  Scenario: Open formatted Markdown
    Given the "list" screen
    When I tap "Launch plan"
    Then I see "This week"
    And I see "Milestones"
