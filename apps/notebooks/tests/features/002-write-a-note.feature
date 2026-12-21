Feature: Write a note

  Scenario: Read back a new note
    Given the "new" screen
    When I type "Weekend plans"
    And I tap "Done"
    Then I see "Weekend plans"
