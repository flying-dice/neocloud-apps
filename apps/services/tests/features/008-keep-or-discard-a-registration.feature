Feature: Keep or discard an unfinished registration

  Scenario: Close an untouched registration
    Given the "register" screen
    When I tap "Cancel"
    Then I see "All Services"
    And I don't see "Restart Delay"

  Scenario: Return to the draft
    Given the "register-discard" screen
    When I tap "Keep Editing"
    Then I see "Restart Delay"

  Scenario: Discard a draft
    Given the "register-discard" screen
    When I tap "Discard Changes"
    Then I see "All Services"
    And I don't see "Restart Delay"
