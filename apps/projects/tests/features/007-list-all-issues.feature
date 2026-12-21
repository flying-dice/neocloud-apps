Feature: Find an issue

  Scenario: Open a matching issue
    Given the "search" screen
    When I tap "Write the pricing copy"
    Then I see "WEB-2"
    And I see "Delete Issue"
