Feature: Browse containers

  Scenario: Open the notes stack alone
    Given the "places" screen
    When I tap "notes"
    Then I see "notes-web"
    And I see "notes-db"
    And I don't see "cache"

  Scenario: Begin creating on an empty Docker
    Given the "empty" screen
    Then I see "No Containers"
    When I tap "New Container"
    Then I see "Choose Image"
