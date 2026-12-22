Feature: Find a site

  Scenario: Match a hostname without matching the site name
    Given the "search" screen
    Then I see "Docs"
    And I don't see "Photos"

  Scenario: Explain an empty search
    Given the "search-none" screen
    Then I see "No Results for “zebra”"
    And I see "Check the spelling or try a new search."
