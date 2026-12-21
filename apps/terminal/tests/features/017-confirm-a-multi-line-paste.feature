Feature: Confirm a multi-line paste (story 017)
  Pasting more than one line asks first, because the shell runs each line as soon as it arrives.

  Scenario: Confirming sends every line
    Given the "paste-alert" screen
    When I tap "Paste"
    Then I don't see "Paste 3 lines?"
    And "Terminal output" shows "git pull"

  Scenario: Cancelling sends nothing
    Given the "paste-alert" screen
    When I tap "Cancel"
    Then I don't see "Paste 3 lines?"
    And "Terminal output" doesn't show "git pull"
