Feature: Remove and prune images
  Removing unused images frees space without disturbing running containers.

  Scenario: Pruning reports the space freed
    Given the "prune-images" screen
    When I tap "Remove Dangling Images"
    Then I see "Freed 410 MB"

  Scenario: A running database prevents image removal
    Given the "image" screen
    When I tap "Remove Image"
    Then I see "Can’t Remove “postgres:17”"
