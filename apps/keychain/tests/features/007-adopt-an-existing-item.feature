Feature: Add an item the keychain has

  Scenario: Explain a missing password
    Given the "add-missing" screen
    Then I see "The keychain has no password for this service and account. Type one to keep it."

  Scenario: List a password already held
    Given the "add" screen
    When I type "ci.example.com"
    And I tap "Account"
    And I type "build-bot"
    And I tap "Save"
    Then I see "Show"
    And I see "ci.example.com"
    When I tap "Show"
    Then I see "sample-ci"
