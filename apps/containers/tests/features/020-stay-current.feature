Feature: Stay current with Docker
  Containers removed outside the app leave the list.

  Scenario: Returning from a missing container shows the remaining services
    Given the "gone" screen
    Then I see "This Container Is Gone"
    When I tap "All Containers"
    Then I see "notes-web"
    And I don't see "notes-db"
