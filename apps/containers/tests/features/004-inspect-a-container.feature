Feature: Inspect a container

  Scenario: Read the database configuration
    Given the "list" screen
    When I tap "notes-db"
    Then I see "postgres:17"
    And I see "Healthy"
    And I see "5432/tcp"
