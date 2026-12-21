Feature: Read a skill and its files

  Scenario: Inspect the release files
    Given the "skill" screen
    Then I see "More"
    When I tap "SKILL.md"
    Then I see "Before publishing"

  Scenario: Read a script as text
    Given the "file-text" screen
    Then I see "correctness"
    And I see "clarity"

  Scenario: Inspect Markdown source
    Given the "file" screen
    When I tap "More"
    And I tap "Source"
    Then I see "name: release-check"
