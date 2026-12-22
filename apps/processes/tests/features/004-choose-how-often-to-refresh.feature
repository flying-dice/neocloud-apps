Feature: Choose how often to refresh

  Scenario: Choose manual readings
    Given the "refresh-menu" screen
    When I tap "Never"
    And I tap "More"
    Then I see "Refresh Now"

  Scenario: Compare timed intervals
    Given the "refresh-menu" screen
    Then I see "Every 2 Seconds"
    And I see "Every 5 Seconds"
