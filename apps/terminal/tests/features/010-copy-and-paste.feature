Feature: Copy and paste (story 010)
  Find the clipboard actions in a running session.

  Scenario: Open clipboard actions
    Given the "session" screen
    When I tap "More"
    Then I see "Copy"
    And I see "Paste"
