Feature: Browse skills

  Scenario: Browse the library
    Given the "list" screen
    Then I see "release-check"
    And I see "scratch"

  Scenario: Start an empty library
    Given the "empty" screen
    Then I see "No Skills"
    When I tap "Add Skill"
    Then I see "New Skill"
