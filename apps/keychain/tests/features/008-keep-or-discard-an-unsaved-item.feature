Feature: Keep or discard an unsaved item

  Scenario: Abandon an empty form
    Given the "add" screen
    When I tap "Cancel"
    Then I don't see "New Item"
    And I see "github.com"

  Scenario: Discard a draft
    Given the "discard" screen
    When I tap "Discard Changes"
    Then I don't see "New Item"
    And I don't see "example.org"
    And I see "github.com"

  Scenario: Resume a draft
    Given the "discard" screen
    When I tap "Keep Editing"
    Then I see "New Item"
    And I see "Save"
