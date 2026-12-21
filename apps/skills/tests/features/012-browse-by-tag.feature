Feature: Browse by tag

  Scenario: Browse release skills
    Given the "tag" screen
    Then I see "release-check"
    And I see "release-notes"
    And I don't see "review-changes"
