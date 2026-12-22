Feature: Duplicate a container

  Scenario: Create a stopped copy
    Given the "duplicate" screen
    When I tap "Create"
    Then I see "notes-web-copy"
    And I see "Start"
    And I don't see "Stop"
