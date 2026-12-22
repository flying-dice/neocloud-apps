Feature: Browse and pull images
  People can check which containers use an image and request another image.

  Scenario: The image shows its size and the database using it
    Given the "images" screen
    When I tap "postgres:17"
    Then I see "438 MB"
    And I see "notes-db"

  Scenario: Pull Image opens the pull form
    Given the "images" screen
    When I tap "Pull Image"
    Then I see "Pull"
