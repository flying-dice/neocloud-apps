Feature: Manage notebooks

  Scenario: Reject a duplicate name
    Given the "new-notebook" screen
    Then I see "There is already a notebook called “Research”."
