Feature: Follow a program's parent and children

  Scenario: Follow the parent
    Given the "process-endings" screen
    When I tap "systemd"
    Then I see "None"

  Scenario: Follow a child
    Given the "process-endings" screen
    When I tap "postgres: walwriter"
    Then I see "postgres: 16/main: walwriter"
