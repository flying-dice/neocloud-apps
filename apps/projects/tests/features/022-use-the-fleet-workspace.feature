Feature: Work on a phone or a tablet

  Scenario: Return from issue detail on a phone
    Given the "issue" screen
    When I tap "Website"
    Then I see "Write the pricing copy"
