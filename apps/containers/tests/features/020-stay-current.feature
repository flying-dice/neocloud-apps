Feature: Stay current with Docker

  Scenario: Return to the list after external removal
    Given the "gone" screen
    Then I see "This Container Is Gone"
    When I tap "All Containers"
    Then I see "notes-web"
    And I don't see "notes-db"
