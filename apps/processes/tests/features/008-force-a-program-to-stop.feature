Feature: Force a program to stop

  Scenario: Check irreversible consequences
    Given the "confirm-force" screen
    Then I see "PID 18442 stops at once. It can’t save its work, and you can’t undo this."

  Scenario: Cancel a forced stop
    Given the "confirm-force" screen
    When I tap "Cancel"
    Then I see "Terminate"

  Scenario: Understand a force-only machine
    Given the "force-only" screen
    Then I see "This machine can only stop a program at once. Stops indexer at once. It can’t save its work, and you can’t undo this."
