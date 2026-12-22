Feature: Remove and prune images

  Scenario: Reclaim dangling images
    Given the "prune-images" screen
    When I tap "Remove Dangling Images"
    Then I see "Freed 410 MB"

  Scenario: Protect the running database
    Given the "image" screen
    When I tap "Remove Image"
    Then I see "Can’t Remove “postgres:17”"
