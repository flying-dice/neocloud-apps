Feature: Change a service's settings

  Scenario: Choose a restart policy
    Given the "restart-menu" screen
    When I tap "Always"
    Then I see "Restart, Always"

  Scenario: Explain an unsupported policy
    Given the "service-unreported" screen
    Then I see "Restart, Not Supported"
