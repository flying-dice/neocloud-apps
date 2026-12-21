Feature: Tag notes and browse by tag

  Scenario: Browse a tag from a note
    Given the "note" screen
    When I tap "Tag launch"
    And I tap "#launch"
    Then I see "#launch"
    And I see "Pricing"
