Feature: Find an item

  Scenario: Find a service ignoring case
    Given the "list" screen
    When I tap "Search"
    And I type "HOST"
    Then I see "host2.lan"
    And I don't see "github.com"

  Scenario: Explain an unmatched search
    Given the "search-none" screen
    Then I see "No Results for “zzz”"
