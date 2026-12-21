Feature: Recover from a failure or an outside change

  Scenario: Offer both versions
    Given the "conflict" screen
    Then I see "Keep Mine"
    And I see "Use Theirs"

  Scenario: Offer to recover a deleted note
    Given the "deleted" screen
    Then I see "Discard"
    And I see "Save as New Note"

  Scenario: Offer another load
    Given the "failed" screen
    Then I see "Notes Didn’t Load"
    And I see "Try Again"
