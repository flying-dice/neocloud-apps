Feature: Add an issue

  Scenario: Submit an issue title
    Given the "adding" screen
    When I type "Check redirects" and press Return
    Then I see "Check redirects"
