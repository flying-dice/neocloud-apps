Feature: Register a service

  Scenario: Offer a new definition
    Given the "register" screen
    Then I see "New Service"
    And I see "Restart Delay"

  Scenario: Explain an invalid name
    Given the "register-invalid" screen
    Then I see "Start with a letter or digit, then use letters, digits, “.”, “_” or “-”, like report-mailer."
