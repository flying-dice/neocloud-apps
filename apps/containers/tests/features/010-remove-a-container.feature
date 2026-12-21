Feature: Remove a container
  A removed container leaves the list, once the person has confirmed.

  Scenario: Confirming removes the container
    Given the "remove" screen
    When I tap "Stop and Remove"
    Then I don't see "notes-db"

  Scenario: Cancelling keeps the container
    Given the "remove" screen
    When I tap "Cancel"
    And I tap "All Containers"
    Then I see "notes-db"
