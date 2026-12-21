Feature: Find a note

  Scenario: Find body matches
    Given the "search" screen
    Then I see "Press kit"
    And I see "Navigation map"

  Scenario: Explain a miss
    Given the "search-empty" screen
    Then I see "No Results for “zebra”"
