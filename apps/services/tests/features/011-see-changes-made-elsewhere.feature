Feature: See changes made elsewhere

  Scenario: Explain a missing service
    Given the "removed" screen
    Then I see "Service Removed"

  Scenario: Keep readings during retries
    Given the "stale" screen
    Then I see "Not updated since 9:38. The machine didn’t answer; Services keeps trying."
    And I see "backup-sync"
