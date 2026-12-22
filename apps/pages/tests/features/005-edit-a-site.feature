Feature: Edit a site

  Scenario: Edit the open site
    Given the "site" screen
    When I tap "Edit"
    Then I see "Edit Site"
    And I see "Hostnames"

  Scenario: Cancel without changing the site
    Given the "edit" screen
    When I tap "Cancel"
    Then I see "Served to everyone on your network."
