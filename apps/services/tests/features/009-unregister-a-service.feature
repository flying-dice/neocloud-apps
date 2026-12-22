Feature: Unregister a service

  Scenario: Explain what will be kept
    Given the "unregister" screen
    Then I see "It’s removed from the service manager and no longer starts. The program it ran is kept."

  Scenario: Cancel removal
    Given the "unregister" screen
    When I tap "Cancel"
    Then I see "Unregister Service"
