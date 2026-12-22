Feature: Use Pages on any NeoCloud node

  Scenario: Explain a node without hosting
    Given the "unavailable" screen
    Then I see "Hosting Unavailable"
    And I see "This node has no way to publish sites. Whoever runs it can turn hosting on."
