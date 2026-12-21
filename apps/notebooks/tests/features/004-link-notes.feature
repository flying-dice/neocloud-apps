Feature: Link notes

  Scenario: Follow a link to pricing
    Given the "note" screen
    When I tap "Agree the Pricing tiers"
    Then I see "Tag business"
