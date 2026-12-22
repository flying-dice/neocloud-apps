Feature: See changes made elsewhere

  Scenario: Explain a missing answer
    Given the "removed" screen
    Then I see "Name Removed"
    And I don't see "Delete This Address"
