Feature: Remove a site

  Scenario: Explain what removing a site leaves behind
    Given the "site" screen
    When I tap "Remove Site"
    Then I see "“Blog” is no longer served. Its folder is not touched."

  Scenario: Cancel removal
    Given the "remove" screen
    When I tap "Cancel"
    Then I see "Served to everyone on your network."
