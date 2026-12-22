Feature: Browse sites

  Scenario: Browse only disabled sites
    Given the "filter-off" screen
    Then I see "Photos"
    And I see "Shop"
    And I don't see "Blog"

  Scenario: Start publishing from an empty list
    Given the "empty" screen
    Then I see "No Sites"
    When I tap "Add Site"
    Then I see "New Site"
