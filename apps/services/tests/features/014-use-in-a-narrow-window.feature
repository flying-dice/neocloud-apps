Feature: Use Services at any size

  Scenario: Open a service on a phone
    Given the "list" screen
    When I tap "backup-sync"
    Then I see "Start Service"
