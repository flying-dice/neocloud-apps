Feature: Delete an item

  Scenario: Cancel removal
    Given the "delete" screen
    When I tap "Cancel"
    Then I see "host2.lan"
    And I see "Show"

  Scenario: Remove the chosen login
    Given the "delete" screen
    When I tap "Delete Item"
    Then I don't see "host2.lan"
    And I see "host10.lan"

  Scenario: Explain a refused removal
    Given the "delete-refused" screen
    Then I see "The keychain didn’t delete this item. Unlock it, then try again."
    And I see "host2.lan"
