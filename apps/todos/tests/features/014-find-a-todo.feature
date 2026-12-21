Feature: Find a todo (story 014)

  Scenario: Search excludes completed matches across lists
    Given the "search" screen
    Then I see "Book the return train"
    And I see "Renew the passport"
    And I don't see "Share the meeting notes"
