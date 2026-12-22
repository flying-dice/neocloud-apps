Feature: Keep or discard unsaved typing

  Scenario: Return to the draft
    Given the "discard" screen
    When I tap "Keep Editing"
    Then I see "New Name"
    And I see "Every Name Under It"

  Scenario: Abandon the draft
    Given the "discard" screen
    When I tap "Discard Changes"
    Then I see "Names"
    And I don't see "Every Name Under It"
