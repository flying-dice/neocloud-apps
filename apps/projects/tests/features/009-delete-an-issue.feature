Feature: Delete an issue

  Scenario: Remove an issue
    Given the "delete-issue" screen
    When I tap "Delete Issue"
    Then I see "Write the pricing copy"
    And I don't see "Fix the footer links"
