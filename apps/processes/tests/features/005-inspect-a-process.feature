Feature: Inspect a process

  Scenario: Inspect status and thread count
    Given the "list" screen
    When I tap "postgres"
    Then I see "PID 1748 · Sleeping"
    And I see "Threads, 12"
