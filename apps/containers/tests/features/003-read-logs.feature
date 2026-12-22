Feature: Read logs

  Scenario: Open logs before the first output
    Given the "list" screen
    When I tap "web-10"
    And I tap "Logs"
    Then I see "No Output"
