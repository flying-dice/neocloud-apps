Feature: Browse services

  Scenario: Read a failure in the list
    Given the "list" screen
    Then I see "backup-sync"
    And I see "Failed · Exited with code 1 at 02:14"

  Scenario: Read the running count in a smaller list
    Given the "search" screen
    Then I see "2 running of 2"
