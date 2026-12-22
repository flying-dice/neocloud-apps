Feature: Know whether this node can keep passwords

  Scenario: Wait for the node
    Given the "opening" screen
    Then I see "Opening the Keychain"
    And I don't see "Add Item"

  Scenario: Explain a missing store
    Given the "unavailable" screen
    Then I see "No Keychain"
    And I see "This node has no Secret Service running, so there is nowhere to keep passwords."
    And I don't see "Add Item"
