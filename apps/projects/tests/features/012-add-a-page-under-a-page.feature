Feature: Add a page under a page

  Scenario: Open a child page
    Given the "page" screen
    When I tap "Colours"
    Then I see "Colours"
    And I don't see "Typography"
    And I see "Edit"

  Scenario: Start a child page
    Given the "page" screen
    When I tap "Add Page Under It"
    Then I see "Cancel"
    And I see "Done"
