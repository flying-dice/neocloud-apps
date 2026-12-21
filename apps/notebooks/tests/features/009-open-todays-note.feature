Feature: Open today's note

  Scenario: Start today’s note
    Given the "list-menu" screen
    When I tap "Today’s Note"
    Then I see "Markdown"
    And I see "Saved"
