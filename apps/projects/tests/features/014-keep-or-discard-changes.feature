Feature: Keep or discard unsaved changes

  Scenario: Discard a title change
    Given the "page-discard" screen
    When I tap "Discard Changes"
    Then I see "Edit"
    And I see "Design"
    And I don't see "Design Principles"
