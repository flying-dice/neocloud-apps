Feature: Compose messages

  Scenario: Cancel a new chat
    Given the "list" screen
    When I tap "New Chat"
    Then I see "Cancel"
    When I tap "Cancel"
    Then I see "Rename the settings module"

  Scenario: Add and remove a file
    Given the "plus-menu" screen
    When I tap "Add Files or Photos"
    Then I see "Remove screenshot.png"
    When I tap "Remove screenshot.png"
    Then I don't see "Remove screenshot.png"

  Scenario: Open slash commands
    Given the "plus-menu" screen
    When I tap "Slash Commands"
    Then I see "Done"
