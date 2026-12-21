Feature: Recover from a failure

  Scenario: Retry opening the keychain
    Given the "failed" screen
    When I tap "Try Again"
    Then I see "github.com"
    And I don't see "Try Again"
