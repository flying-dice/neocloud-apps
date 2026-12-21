Feature: Recover from a failure

  Scenario: Stay in the note after a failed save
    Given the "save-failed" screen
    When I tap "New Note"
    Then I see "This Note Isn’t Saved"
    When I tap "Stay"
    Then I see "Not saved. Your text is still here."

  Scenario: See how to retry loading
    Given the "failed" screen
    Then I see "Notes Didn’t Load"
    Then I see "Try Again"
