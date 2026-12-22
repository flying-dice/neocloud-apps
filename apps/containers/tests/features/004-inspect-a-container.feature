Feature: Inspect a container
  The card identifies what the database runs and how it is doing.

  Scenario: The card shows the image, health and port
    Given the "list" screen
    When I tap "notes-db"
    Then I see "postgres:17"
    And I see "Healthy"
    And I see "5432/tcp"
