Feature: Read the server's log

  Scenario: Explain an empty log
    Given the "log-empty" screen
    Then I see "No Log"
    And I see "The server has no container. It writes here once a site is on."

  Scenario: Offer retry when the log stops updating
    Given the "log-failed" screen
    Then I see "The log couldn’t be read. This is what it said last."
    And I see "Try Again"
