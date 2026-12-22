Feature: Manage a stack
  A removed stack and its containers leave the list, once the person has confirmed.

  Scenario: Confirming removes the stack
    Given the "stack-remove" screen
    When I tap "Remove Stack"
    Then I don't see "notes-web"

  Scenario: Cancel removal and retain both services
    Given the "stack-remove" screen
    When I tap "Cancel"
    Then I see "notes-db"
    And I see "notes-web"
