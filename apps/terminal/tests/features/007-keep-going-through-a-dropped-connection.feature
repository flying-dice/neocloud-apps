Feature: Keep going through a dropped connection (story 007)
  Keep earlier output visible during an outage.

  Scenario: The host stops answering
    Given the "away" screen
    Then I see "The host isn’t answering. What you type is sent when the connection is back."
    And "Terminal output" shows "built in 3.21s"
