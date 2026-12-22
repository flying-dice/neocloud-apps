Feature: Recover when the server is not answering

  Scenario: Recover after a port conflict
    Given the "not-running" screen
    Then I see "Port 53 is already taken on this machine."
    When I tap "Retry"
    Then I see "Answering on port 53"
    And I don't see "Retry"

  Scenario: Explain stale settings
    Given the "older-settings" screen
    Then I see "Its container was made before the last change."
    And I see "Retry"

  Scenario: Explain a restart loop
    Given the "restarting" screen
    Then I see "Its log says why."
    And I see "Retry"
