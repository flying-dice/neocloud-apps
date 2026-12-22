Feature: Browse assistants

  Scenario: Find a name without matching its case
    Given the "list" screen
    When I tap "Search"
    And I type "build"
    Then I see "Build Bot"
    And I don't see "Claude Code"

  Scenario: Search by kind
    Given the "list" screen
    When I tap "Search"
    And I type "remote"
    Then I see "Review Assistant"
    And I don't see "Local Helper"

  Scenario: Open the kind lists
    Given the "list" screen
    When I tap "Lists"
    Then I see "Remote"
    And I see "Container"
    And I see "Program"

  Scenario: Browse containers
    Given the "lists" screen
    When I tap "Container"
    Then I see "Claude Code"
    And I don't see "Build Bot"

  Scenario: Browse remote assistants
    Given the "lists" screen
    When I tap "Remote"
    Then I see "Build Bot"
    And I don't see "Claude Code"

  Scenario: Find local programs
    Given the "lists" screen
    When I tap "Program"
    Then I see "Local Helper"
    And I don't see "Build Bot"

  Scenario: Recognise an unavailable registry
    Given the "failed" screen
    Then I see "Assistants Didn’t Load"
    And I see "Try Again"
    And I don't see "Build Bot"
