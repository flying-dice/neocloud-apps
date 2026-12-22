Feature: Find apps
  Find a registered app by its name or what it does.

  Scenario: Browse installed apps
    Given the "home" screen
    Then I see "Agents"
    And I see "Notes"
    And I see "Todos"
    And I see "Search apps"

  Scenario: Narrow the grid by name regardless of case
    Given the "home" screen
    When I tap "Search apps"
    And I type "nOtEs"
    Then I see "Notes"
    And I don't see "Notebooks"
    And I don't see "Agents"

  Scenario: Find an app by description
    Given the "home" screen
    When I tap "Search apps"
    And I type "docker"
    Then I see "Containers"
    And I don't see "Notes"

  Scenario: Launch the first match from the keyboard
    Given the "home" screen
    When I tap "Search apps"
    And I type "notes" and press Return
    Then I see "Notes: window menu"
