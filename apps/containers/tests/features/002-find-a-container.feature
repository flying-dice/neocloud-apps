Feature: Find a container
  Search matches names and images without regard to case.

  Scenario: An uppercase image search finds the database
    Given the "list" screen
    When I tap "Search"
    And I type "POSTGRES"
    Then I see "notes-db"
    And I don't see "notes-web"

  Scenario: An empty result names the query
    Given the "search-none" screen
    Then I see "No Results for “zzz”"
