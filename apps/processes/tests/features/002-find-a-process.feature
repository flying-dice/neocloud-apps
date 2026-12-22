Feature: Find a process

  Scenario: Find related workers
    Given the "search" screen
    Then I see "postgres: walwriter"
    And I see "4 of 22 Processes"

  Scenario: Repeat the unmatched term
    Given the "no-results" screen
    Then I see "No Results for “zzz”"
