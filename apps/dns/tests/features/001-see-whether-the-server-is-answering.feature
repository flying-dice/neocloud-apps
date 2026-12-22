Feature: See whether the server is answering

  Scenario: Read the active port
    Given the "places" screen
    Then I see "Answering on port 53"

  Scenario: Recognise a pending start
    Given the "turning-on" screen
    Then I see "Turning on…"
    And I don't see "Retry"

  Scenario: Recognise a pending stop
    Given the "turning-off" screen
    Then I see "Turning off…"
    And I don't see "Retry"

  Scenario: Recognise settings being applied
    Given the "remaking" screen
    Then I see "Running with older settings, updating…"
    And I don't see "Retry"
