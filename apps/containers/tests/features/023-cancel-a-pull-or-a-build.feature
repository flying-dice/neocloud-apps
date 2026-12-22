Feature: Cancel a pull or a build
  Stopping work early leaves a cancellation message.

  Scenario: Cancelling a pull reports cancellation
    Given the "pulling" screen
    When I tap "Cancel Pull"
    Then I see "Pull cancelled"

  Scenario: Cancelling a recipe build reports cancellation
    Given the "recipe-building" screen
    When I tap "Cancel"
    Then I see "Build cancelled"
