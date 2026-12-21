Feature: Delete a page

  Scenario: Delete the design tree
    Given the "delete-page" screen
    Then I see "The 2 pages under it are deleted with it. You can’t undo this."
    When I tap "Delete Page"
    Then I see "Launch plan"
    And I don't see "Colours"
    And I don't see "Design"
