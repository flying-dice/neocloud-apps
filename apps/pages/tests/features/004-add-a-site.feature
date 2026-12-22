Feature: Add a site

  Scenario: Start adding a folder
    Given the "list" screen
    When I tap "Add Site"
    Then I see "New Site"
    And I see "Hostnames"

  Scenario: Explain an invalid port
    Given the "new-error" screen
    Then I see "The port is a number from 1 to 65535, like 8081."

  Scenario: Keep a refused folder open for correction
    Given the "new-refused" screen
    Then I see "The folder is not there."
    And I see "New Site"
