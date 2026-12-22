Feature: Browse and pull images

  Scenario: Check who uses an image before pulling
    Given the "images" screen
    When I tap "postgres:17"
    Then I see "438 MB"
    And I see "notes-db"

  Scenario: Open the pull form
    Given the "images" screen
    When I tap "Pull Image"
    Then I see "Pull"
