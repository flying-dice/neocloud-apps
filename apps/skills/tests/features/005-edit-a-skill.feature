Feature: Rename a skill or a file, and remove a file

  Scenario: Cancel a rename
    Given the "rename-skill" screen
    When I tap "Cancel"
    Then I see "release-check"
    And I see "More"

  Scenario: Remove a supporting file
    Given the "file-menu" screen
    When I tap "Delete File"
    And I tap "Delete File"
    Then I see "Add File"
    And I don't see "checks.md"
