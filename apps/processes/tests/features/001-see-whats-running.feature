Feature: See what is running

  Scenario: Read usage above one core
    Given the "list" screen
    Then I see "119%"
    And I see "506 MB"

  Scenario: Wait for CPU sampling
    Given the "first-reading" screen
    Then I see "No CPU yet"

  Scenario: Wait for the first reading
    Given the "loading" screen
    Then I see "Reading the Machine…"

  Scenario: Distinguish an empty machine
    Given the "empty" screen
    Then I see "No Processes"
