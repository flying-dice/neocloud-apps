Feature: See what links here

  Scenario: Find the note that mentions Pricing
    Given the "list" screen
    When I tap "Pricing"
    And I tap "Launch plan, Agree the Pricing tiers"
    Then I see "This week"
