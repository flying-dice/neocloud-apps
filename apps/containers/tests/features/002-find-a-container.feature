Feature: Find a container

  Scenario: Find by image regardless of case
    Given the "list" screen
    When I tap "Search"
    And I type "POSTGRES"
    Then I see "notes-db"
    And I don't see "notes-web"

  Scenario: Name a search with no match
    Given the "search-none" screen
    Then I see "No Results for “zzz”"
