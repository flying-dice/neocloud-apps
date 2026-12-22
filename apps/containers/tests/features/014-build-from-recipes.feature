Feature: Build images from recipes
  A recipe keeps the result of its last build until removed.

  Scenario: A failed build remains visible on the recipe
    Given the "recipes" screen
    When I tap "atlas-indexer:1.7"
    Then I see "Build failed yesterday"

  Scenario: Confirming removes only the chosen recipe
    Given the "recipe-remove" screen
    When I tap "Remove Recipe"
    Then I don't see "neocloud/notes:dev"
    And I see "atlas-indexer:1.7"
