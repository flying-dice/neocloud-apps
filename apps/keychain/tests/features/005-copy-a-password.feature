Feature: Copy a password

  Scenario: Copy without revealing
    Given the "item" screen
    When I tap "Copy Account"
    Then I see "Copied"
    And I don't see "Copy Password"

  Scenario: Copy a revealed password
    Given the "shown" screen
    When I tap "Copy Password"
    Then I see "Copied"
