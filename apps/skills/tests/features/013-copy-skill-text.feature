Feature: Copy a file's text

  Scenario: Copy without leaving the file
    Given the "file-menu" screen
    When I tap "Copy"
    Then I see "Edit"
    And I see "Checks"
