Feature: Sort the programs

  Scenario: Bring the largest program into view
    Given the "sort-menu" screen
    When I tap "Memory"
    Then I see "indexer"
    And I see "1.2 GB"

  Scenario: Find the lowest PID
    Given the "sort-menu" screen
    When I tap "PID"
    Then I see "systemd"
    And I see "PID 1 · root"
