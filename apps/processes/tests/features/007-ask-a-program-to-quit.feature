Feature: Ask a program to quit

  Scenario: Review a polite request
    Given the "confirm-terminate" screen
    Then I see "Terminate indexer?"
    And I see "PID 18442 is asked to quit. It can save its work first, or ignore the request."

  Scenario: Cancel a polite request
    Given the "confirm-terminate" screen
    When I tap "Cancel"
    Then I see "Force Terminate"

  Scenario: Read the outcome
    Given the "asked" screen
    Then I see "Asked indexer to quit. If it keeps running, it ignored the request."
