Feature: Delete a note

  Scenario: Cancel deleting the open note
    Given the "delete" screen
    When I tap "Cancel"
    Then I see "This week"

  Scenario: Remove the confirmed note
    Given the "delete" screen
    When I tap "Delete"
    Then I see "Pricing"
    And I don't see "Launch plan"
