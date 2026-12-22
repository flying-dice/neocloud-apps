Feature: Narrow the list by state

  Scenario: Include a starting service
    Given the "running" screen
    Then I see "redis"
    And I see "Starting · Waiting for the socket"
    And I don't see "backup-sync"

  Scenario: Explain an empty Failed list
    Given the "filter-empty" screen
    Then I see "No service has failed."
