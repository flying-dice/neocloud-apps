Feature: Start, stop and restart a service

  Scenario: Stop a running service
    Given the "service" screen
    When I tap "Stop Service"
    Then I see "Stopped just now"

  Scenario: Offer a new start after failure
    Given the "service-failed" screen
    Then I see "Start Service"
    And I see "Restart Service"
