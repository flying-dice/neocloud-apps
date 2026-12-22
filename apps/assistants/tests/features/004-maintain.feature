Feature: Maintain registrations

  Scenario: Edit a container
    Given the "card" screen
    When I tap "Edit"
    Then I see "Cancel"
    And I see "Done"
    And I see "image"

  Scenario: Edit a remote assistant
    Given the "card-remote" screen
    When I tap "Edit"
    Then I see "address"
    And I don't see "command"

  Scenario: Cancel an unchanged edit
    Given the "edit" screen
    When I tap "Cancel"
    Then I see "Edit"
    And I don't see "Cancel"

  Scenario: Remove a registration after confirming
    Given the "list" screen
    When I swipe left on "Build Bot"
    And I tap "Delete"
    Then I see "Delete Assistant"
    When I tap "Delete Assistant"
    Then I don't see "Build Bot"
    And I see "Claude Code"
