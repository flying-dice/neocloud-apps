Feature: Keep working when a reading fails

  Scenario: Keep the last reading
    Given the "failed" screen
    Then I see "Showing the last reading."
    And I see "indexer"
    And I see "Try Again"

  Scenario: Offer recovery before any reading
    Given the "unreachable" screen
    Then I see "Readings Unavailable"
    And I see "Try Again"
