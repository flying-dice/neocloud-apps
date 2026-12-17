Feature: See changes made elsewhere
  Story: ../../requirements/stories/011-see-changes-made-elsewhere.md
  Scenario: Keep the last reading during a temporary refresh failure
    Given I have opened a service
    When the manager becomes unavailable
    Then Services labels the reading as stale and keeps the selected service
    When the manager answers again with a changed state
    Then the detail reflects the new state and the warning clears
