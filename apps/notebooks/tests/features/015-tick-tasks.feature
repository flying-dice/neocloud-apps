Feature: Tick tasks while reading
  The shared scenario checks which tasks the person can read.
  The browser checks tick and untick the checkbox and verify the saved Markdown.

  Scenario: Read the tasks under This week
    Given the "list" screen
    When I tap "Launch plan"
    Then I see "Agree the Pricing tiers"
    And I see "Ask the agents for common questions"
