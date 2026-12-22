Feature: Browse containers
  A stack narrows the list. An empty Docker offers a way to create a container.

  Scenario: Opening notes shows only its containers
    Given the "places" screen
    When I tap "notes"
    Then I see "notes-web"
    And I see "notes-db"
    And I don't see "cache"

  Scenario: An empty Docker opens the creation form
    Given the "empty" screen
    Then I see "No Containers"
    When I tap "New Container"
    Then I see "Choose Image"
