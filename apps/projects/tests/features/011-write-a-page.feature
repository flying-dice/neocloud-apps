Feature: Read and write a page

  Scenario: Keep a new page
    Given the "new-page" screen
    When I type "Schedule"
    And I tap "Done"
    Then I see "Schedule"
    And I see "Edit"
