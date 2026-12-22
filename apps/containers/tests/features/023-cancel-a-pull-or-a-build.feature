Feature: Cancel a pull or a build

  Scenario: Cancel the running pull
    Given the "pulling" screen
    When I tap "Cancel Pull"
    Then I see "Pull cancelled"

  Scenario: Cancel a recipe build
    Given the "recipe-building" screen
    When I tap "Cancel"
    Then I see "Build cancelled"
