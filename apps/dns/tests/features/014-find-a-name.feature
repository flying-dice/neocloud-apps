Feature: Find a name

  Scenario: Explain a failed search
    Given the "search-none" screen
    Then I see "No Results for “zzz”"

  Scenario: Match a name regardless of case
    Given the "names" screen
    When I tap "Search"
    And I type "PLEX"
    Then I see "plex.home"
    And I don't see "nas.home"
