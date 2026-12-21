Feature: Know when the keychain is waiting

  Scenario: Wait to reveal
    Given the "asking" screen
    Then I see "It may ask you to allow this."
    And I don't see "Copy Password"

  Scenario: Wait to save
    Given the "adding" screen
    Then I see "Asking the keychain… It may ask you to allow this."

  Scenario: Wait to delete
    Given the "deleting" screen
    Then I see "It may ask you to allow this."
