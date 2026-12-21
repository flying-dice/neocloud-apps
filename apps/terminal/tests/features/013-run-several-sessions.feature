Feature: Run several sessions (story 013)
  The person can hold several sessions, start another at any time, and move between them without losing any.

  Scenario: A new session leaves the others as they were
    Given the "list" screen
    When I tap "New Session"
    Then I see "Session 4"
    When I tap "Sessions"
    Then I see "Session 4"
    And I see "neocloud@vos-dev: ~/notes"
    And I see "neocloud@vos-dev: /var/log"

  Scenario: Switching to a session shows its own output
    Given the "list" screen
    When I tap "neocloud@vos-dev: /var/log"
    Then "Terminal output" shows "keychain: token renewed"
