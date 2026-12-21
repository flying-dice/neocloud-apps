Feature: Find a skill

  Scenario: Match descriptions
    Given the "search" screen
    Then I see "release-check"
    And I see "release-notes"
    And I don't see "scratch"
