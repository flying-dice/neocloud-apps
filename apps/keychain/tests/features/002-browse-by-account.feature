Feature: Browse by account

  Scenario: Browse one login
    Given the "account" screen
    Then I see "host2.lan"
    And I see "host10.lan"
    And I don't see "github.com"
    And I see "4 Items"
