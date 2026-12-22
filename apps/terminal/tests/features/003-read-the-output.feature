Feature: Read the output (story 003)
  Read earlier output and return to the latest line.

  Scenario: Resume following the log
    Given the "scrolled" screen
    Then I see "Scroll to Latest"
    When I tap "Scroll to Latest"
    Then I don't see "Scroll to Latest"
    And "Terminal output" shows "keychain: token renewed"

  Scenario: Read the last command after exit
    Given the "exited" screen
    Then "Terminal output" shows "logout"
