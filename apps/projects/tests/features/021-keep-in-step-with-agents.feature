Feature: See agents' changes arrive

  Scenario: Warn before overwriting an agent edit
    Given the "page-stale" screen
    Then I see "An agent changed this page since you began. Done replaces its version with yours."
