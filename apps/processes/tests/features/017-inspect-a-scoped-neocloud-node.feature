Feature: Work within what the node reports

  Scenario: Check identity before stopping
    Given the "confirm-force" screen
    Then I see "Force Terminate indexer?"
    And I see "PID 18442 stops at once. It can’t save its work, and you can’t undo this."
