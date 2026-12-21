Feature: Complete and restore a todo (story 003)

  Scenario: Completing a task takes it out of Today
    Given the "today" screen
    When I tap "Complete Review the rollout checklist"
    Then I don't see "Review the rollout checklist"
    And I see "Send the venue deposit"

  Scenario: Restoring a task takes it out of Completed
    Given the "completed" screen
    When I tap "Restore Water the plants"
    Then I don't see "Water the plants"
    And I see "Share the meeting notes"
