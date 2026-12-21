Feature: Browse a notebook's notes

  Scenario: Browse bookmarked notes
    Given the "places" screen
    When I tap "Bookmarked"
    Then I see "Pricing"
    And I don't see "Navigation map"

  Scenario: See how to get started
    Given the "empty" screen
    Then I see "No Notes"
    When I tap "New Note"
    Then I see "Markdown"
