Feature: Use Containers on a NeoCloud node

  Scenario: Explain unavailable images
    Given the "limited-places" screen
    When I tap "Images"
    Then I see "Images Aren’t Shared"

  Scenario: Explain missing controls on the database
    Given the "limited-container" screen
    Then I see "This node’s Docker doesn’t share starting and stopping, logs or changes with Containers."
