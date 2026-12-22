Feature: Inspect services where changes aren't allowed

  Scenario: Explain inspection without changes
    Given the "readonly" screen
    Then I see "This machine’s service manager only reports services: starting, stopping and changing them isn’t available here."
    And I don't see "Stop Service"
    And I don't see "Restart Service"
