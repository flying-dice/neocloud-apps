Feature: Manage windows
  Open an app and use its window menu to move between apps.

  Scenario: Open a window from the grid
    Given the "home" screen
    When I tap "Notes"
    Then I see "Notes: window menu"

  Scenario: Return to the launcher
    Given the "home" screen
    When I tap "Notes"
    And I tap "Notes: window menu"
    And I tap "Home Screen"
    Then I see "Search apps"
    And I see "Containers"

  Scenario: Switch to another app through Home
    Given the "home" screen
    When I tap "Notes"
    And I tap "Notes: window menu"
    And I tap "Home Screen"
    And I tap "Containers"
    Then I see "Containers: window menu"

  Scenario: Reload and access the same window again
    Given the "home" screen
    When I tap "Notes"
    And I tap "Notes: window menu"
    And I tap "Reload"
    Then I don't see "Home Screen"
    When I tap "Notes: window menu"
    Then I see "Home Screen"
