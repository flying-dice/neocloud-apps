Feature: Find a service

  Scenario: Find both queue workers
    Given the "search" screen
    Then I see "worker2"
    And I see "worker10"
    And I don't see "nginx"

  Scenario: Repeat an unmatched query
    Given the "search-empty" screen
    Then I see "No Results for “zzz”"
