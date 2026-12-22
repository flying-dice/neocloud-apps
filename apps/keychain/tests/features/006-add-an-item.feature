Feature: Add an item

  Scenario: Prevent duplicate entries
    Given the "add-duplicate" screen
    Then I see "This item is here already."

  Scenario: Save a new login
    Given the "add" screen
    When I type "test.example"
    And I tap "Account"
    And I type "tester"
    And I tap "Password"
    And I type "fiction"
    And I tap "Save"
    Then I see "Show"
    And I see "test.example"
    And I don't see "Copy Password"
