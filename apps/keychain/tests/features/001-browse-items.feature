Feature: Browse the items the node keeps

  Scenario: Start an empty keychain
    Given the "empty" screen
    Then I see "No Items"
    When I tap "Add Item"
    Then I see "New Item"

  Scenario: Read both names before revealing anything
    Given the "item-long" screen
    Then I see "staging-database-cluster.eu-west.internal.example.com"
    And I see "deploy-automation-service-account"
    And I see "Show"
    And I don't see "Copy Password"
