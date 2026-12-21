Feature: Keep or discard unsaved changes

  Scenario: Keep writing
    Given the "discard" screen
    When I tap "Keep Editing"
    Then I see "Save"
    And I don't see "Discard Changes"

  Scenario: Discard the draft
    Given the "discard" screen
    When I tap "Discard Changes"
    Then I see "SKILL.md"
    And I don't see "Save"
