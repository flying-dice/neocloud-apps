Feature: Delete a skill

  Scenario: Cancel deletion
    Given the "delete-skill" screen
    When I tap "Cancel"
    Then I see "checks.md"

  Scenario: Delete a skill
    Given the "delete-skill" screen
    When I tap "Delete Skill"
    Then I see "release-notes"
    And I don't see "release-check"
