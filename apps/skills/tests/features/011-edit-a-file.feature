Feature: Edit a file

  Scenario: Preview the instructions
    Given the "editor" screen
    When I tap "Preview"
    Then I see "Before publishing"
    When I tap "Write"
    Then I see "Save"
