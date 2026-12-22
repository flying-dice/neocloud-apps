Feature: See what the server is doing

  Scenario: Count only served sites
    Given the "list" screen
    Then I see "Serving 5 Sites"
    And I see "Docker on this machine"

  Scenario: Explain a rebuild
    Given the "rebuilding" screen
    Then I see "Restarting"
    And I see "Not served yet"

  Scenario: Distinguish disabled sites from an empty list
    Given the "all-off" screen
    Then I see "Every Site Is Off"
    And I see "Blog"
