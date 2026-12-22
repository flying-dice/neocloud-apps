Feature: Read logs
  The logs explain when a container has written nothing.

  Scenario: A new container reports no output
    Given the "list" screen
    When I tap "web-10"
    And I tap "Logs"
    Then I see "No Output"
