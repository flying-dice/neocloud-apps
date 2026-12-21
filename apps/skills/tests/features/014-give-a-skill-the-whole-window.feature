Feature: Give a skill the whole window

  Scenario: Read in a narrow window
    Given the "skill" screen
    Then I see "checks.md"
    And I don't see "Full Screen"
