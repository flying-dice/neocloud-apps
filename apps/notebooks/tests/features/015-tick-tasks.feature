Feature: Tick tasks while reading

  Scenario: Read the tasks under This week
    Given the "list" screen
    When I tap "Launch plan"
    Then I see "Agree the Pricing tiers"
    And I see "Ask the agents for common questions"
