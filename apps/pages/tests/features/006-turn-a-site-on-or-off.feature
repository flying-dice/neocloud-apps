Feature: Turn a site on or off

  Scenario: Identify the site being switched off
    Given the "changing-site" screen
    Then I see "Turning off Blog…"
