Feature: Inspect conversations

  Scenario: Return to the group from its details
    Given the "group-details" screen
    When I tap "Done"
    Then I see "Are we ready to cut 0.4.0?"

  Scenario: Inspect an assistant
    Given the "card" screen
    Then I see "Open in Assistants"
    When I tap "Done"
    Then I see "Rename the settings module to preferences and update the imports."
