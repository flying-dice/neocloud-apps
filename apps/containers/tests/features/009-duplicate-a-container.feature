Feature: Duplicate a container
  A copy stays stopped until the person chooses to start it.

  Scenario: Creating a copy gives it a new name and leaves it stopped
    Given the "duplicate" screen
    When I tap "Create"
    Then I see "notes-web-copy"
    And I see "Start"
    And I don't see "Stop"
