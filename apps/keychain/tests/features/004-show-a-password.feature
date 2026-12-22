Feature: Show a password

  Scenario: Reveal and hide again
    Given the "item" screen
    Then I don't see "sample-Il1O0-correct-horse"
    When I tap "Show"
    Then I see "sample-Il1O0-correct-horse"
    When I tap "Hide"
    Then I see "Show"
    And I don't see "sample-Il1O0-correct-horse"

  Scenario: Explain a locked keychain
    Given the "refused" screen
    Then I see "The keychain is locked or said no. Unlock it, then try again."
