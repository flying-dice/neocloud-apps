Feature: Recover when nothing loads

  Scenario: Wait for the manager
    Given the "loading" screen
    Then I see "Asking the service manager…"

  Scenario: Offer a retry
    Given the "failed" screen
    Then I see "Services Didn’t Load"
    And I see "Try Again"

  Scenario: Begin the first registration
    Given the "empty" screen
    When I tap "Add Service…"
    Then I see "Restart Delay"

  Scenario: Explain why services are unavailable
    Given the "no-manager" screen
    Then I see "No Service Manager"
