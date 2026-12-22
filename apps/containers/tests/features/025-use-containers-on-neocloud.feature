Feature: Use Containers on a NeoCloud node
  The node explains what its operator has made available.

  Scenario: Unshared images are distinguished from an empty list
    Given the "limited-places" screen
    When I tap "Images"
    Then I see "Images Aren’t Shared"

  Scenario: The database card explains missing permissions
    Given the "limited-container" screen
    Then I see "This node’s Docker doesn’t share starting and stopping, logs or changes with Containers."
