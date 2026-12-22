Feature: Choose which Docker

  Scenario: Offer local and remote hosts
    Given the "settings-docker" screen
    Then I see "This Machine"
    And I see "Another Machine"
