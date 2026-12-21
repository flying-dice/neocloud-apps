Feature: Browse a project's pages

  Scenario: Read the design principles
    Given the "pages" screen
    When I tap "Design"
    Then I see "Pages Under It"
    And I see "Colours"
