Feature: Filter and find a service
  Stories: ../../requirements/stories/002-filter-by-state.md and ../../requirements/stories/003-find-a-service.md
  Scenario: Find a service with the keyboard without changing filter counts
    Given I have opened Services
    When I choose Running and search for part of a name without matching its case
    Then the list shows the matching service and the filter counts are unchanged
    When I tab to the result and press Enter
    Then I see that service's details
    When I switch to a filter that excludes that service
    Then that service is no longer selected
