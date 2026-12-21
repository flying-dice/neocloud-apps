Feature: See the graph of links

  Scenario: Open a point on the map
    Given the "graph" screen
    Then I see "10 notes · 8 links"
    When I tap "Pricing"
    Then I see "Tag business"
